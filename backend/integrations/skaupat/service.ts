import type { CatalogLanguage, CatalogPage } from "../../models/catalog";
import { skaupatConfig as config } from "./config";
import { mapSKaupatProduct, record } from "./mapper";
import { inspectDenial, type DenialDiagnostics } from "../http-diagnostics";

export interface CatalogFailureDetails extends Partial<DenialDiagnostics> {
  reason: "NETWORK" | "HTTP_STATUS" | "REDIRECT" | "CONTENT_TYPE" | "INVALID_JSON" | "ENVELOPE" | "PRODUCTS" | "TIMEOUT" | "GRAPHQL" | "PERSISTED_QUERY" | "STORE" | "PAGINATION";
  upstreamStatus?: number;
  networkCode?: string;
}
export class CatalogError extends Error {
  constructor(public code: "UPSTREAM" | "UPSTREAM_FORBIDDEN" | "TIMEOUT" | "FORMAT" | "RATE_LIMIT" | "QUERY_UNAVAILABLE", public status = 502,
    public details?: CatalogFailureDetails) { super(code); }
}
function networkCode(error: unknown): string | undefined {
  const failure = record(error);
  const code = record(failure.cause).code ?? failure.code;
  // Only stable error identifiers are exposed, never messages, URLs, response bodies or certificates.
  const allowed = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EACCES", "EPERM",
    "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "ERR_TLS_CERT_ALTNAME_INVALID", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET"]);
  return typeof code === "string" && allowed.has(code) ? code : undefined;
}
export interface CatalogQuery { query: string; storeId: string; language: CatalogLanguage; offset: number; limit: number }
export function searchUrl(input: CatalogQuery): URL {
  const url = new URL(config.baseUrl);
  url.search = new URLSearchParams({ operationName: config.operationName,
    variables: JSON.stringify({ facets: [{ key: "brandName", order: "asc" }, { key: "category" }, { key: "labels" }],
      limit: input.limit, from: input.offset, loop54DirectSearch: true, queryString: input.query,
      storeId: input.storeId, useRandomId: true }),
    extensions: JSON.stringify({ persistedQuery: { version: 1, sha256Hash: config.queryHash } }),
  }).toString();
  return url;
}
export function createCatalogService(fetcher: typeof fetch = fetch) {
  const cache = new Map<string, { expires: number; page: CatalogPage }>();
  return async function search(input: CatalogQuery, signal?: AbortSignal): Promise<CatalogPage> {
    signal?.throwIfAborted();
    const url = searchUrl(input).href;
    const cacheKey = `${input.language}:${url}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return structuredClone(cached.page);
    const timeout = AbortSignal.timeout(config.timeoutMs);
    try {
      const response = await fetcher(url, { method: "GET", headers: {
        Accept: "application/graphql-response+json,application/json;q=0.9", "Accept-Language": input.language,
        "Content-Type": "application/json",
        Origin: config.requestOrigin, "x-client-name": config.clientName, "x-client-version": config.clientVersion,
      }, cache: "no-store", redirect: "manual",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
      const isJson = response.headers.get("content-type")?.includes("json");
      if (response.status === 403)
        throw new CatalogError("UPSTREAM_FORBIDDEN", 502, { reason: "HTTP_STATUS", upstreamStatus: 403, ...await inspectDenial(response) });
      // Rejected/HTML responses must release their streams instead of occupying pooled connections.
      if (!response.ok || !isJson) await response.body?.cancel().catch(() => undefined);
      if (response.status >= 300 && response.status < 400)
        throw new CatalogError("UPSTREAM", 502, { reason: "REDIRECT", upstreamStatus: response.status });
      if (response.status === 429) throw new CatalogError("RATE_LIMIT", 429, { reason: "HTTP_STATUS", upstreamStatus: 429 });
      if (!response.ok) throw new CatalogError("UPSTREAM", 502, { reason: "HTTP_STATUS", upstreamStatus: response.status });
      if (!isJson)
        throw new CatalogError("FORMAT", 502, { reason: "CONTENT_TYPE", upstreamStatus: response.status });
      let raw: unknown;
      try { raw = await response.json(); } catch { throw new CatalogError("FORMAT", 502, { reason: "INVALID_JSON" }); }
      const envelope = record(raw);
      if (Array.isArray(envelope.errors) && envelope.errors.length) {
        const unavailable = envelope.errors.some(error => record(record(error).extensions).code === "PERSISTED_QUERY_NOT_FOUND"
          || record(error).message === "PersistedQueryNotFound");
        throw new CatalogError(unavailable ? "QUERY_UNAVAILABLE" : "UPSTREAM", 502, { reason: unavailable ? "PERSISTED_QUERY" : "GRAPHQL" });
      }
      const store = record(record(envelope.data).store);
      if (typeof store.id !== "string") throw new CatalogError("FORMAT", 502, { reason: "ENVELOPE" });
      if (store.id !== input.storeId) throw new CatalogError("FORMAT", 502, { reason: "STORE" });
      const result = record(store.products), rows = result.productListItems;
      if (!Array.isArray(rows)) throw new CatalogError("FORMAT", 502, { reason: "ENVELOPE" });
      const { total, from, limit } = result;
      if (!Number.isSafeInteger(total) || (total as number) < 0 || from !== input.offset || limit !== input.limit
        || rows.length > input.limit || (rows.length > 0 && input.offset + rows.length > (total as number)))
        throw new CatalogError("FORMAT", 502, { reason: "PAGINATION" });
      const products = rows.map(row => mapSKaupatProduct(record(row).product, input.storeId, input.language)).filter(p => p !== null);
      if (rows.some(row => {
        const id = record(record(row).product).id;
        return typeof id !== "string" || !id.trim();
      }))
        throw new CatalogError("FORMAT", 502, { reason: "PRODUCTS" });
      const page: CatalogPage = { products, offset: input.offset, limit: input.limit, total: total as number,
        hasMore: rows.length > 0 && input.offset + rows.length < (total as number),
        storeId: input.storeId, fetchedAt: new Date().toISOString() };
      cache.delete(cacheKey);
      cache.set(cacheKey, { expires: Date.now() + config.cacheMs, page });
      while (cache.size > config.maxCacheEntries) cache.delete(cache.keys().next().value!);
      return structuredClone(page);
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (timeout.aborted) throw new CatalogError("TIMEOUT", 504, { reason: "TIMEOUT" });
      if (error instanceof CatalogError) throw error;
      throw new CatalogError("UPSTREAM", 502, { reason: "NETWORK", networkCode: networkCode(error) });
    }
  };
}
export const searchCatalog = createCatalogService();
