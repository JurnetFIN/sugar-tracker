import type { Product } from "../../models/types";
import { fineliConfig as config } from "./config";
import { mapFineliFood, validFineliComponents } from "./mapper";
import { inspectDenial, type DenialDiagnostics } from "../http-diagnostics";

export interface ProductProvider {
  search(query: string, signal?: AbortSignal): Promise<{ products: Product[]; truncated: boolean }>;
  get(id: string, signal?: AbortSignal): Promise<Product | null>;
}
export class FineliError extends Error {
  constructor(public code: "FINELI_UPSTREAM" | "FINELI_FORBIDDEN" | "FINELI_TIMEOUT" | "FINELI_FORMAT" | "FINELI_RATE_LIMIT",
    public status = 502, public details?: Partial<DenialDiagnostics> & { reason: string; upstreamStatus?: number; networkCode?: string; resource?: string }) { super(code); }
}
export function createFineliProvider(fetcher: typeof fetch = fetch): ProductProvider {
  const cache = new Map<string, { expires: number; value: unknown; fetchedAt: string }>();
  async function load(path: string, signal?: AbortSignal, ttl = config.cacheMs) {
    const resource = path === "components" ? "components" : path.startsWith("foods?") ? "search" : "food";
    signal?.throwIfAborted();
    const cached = cache.get(path);
    if (cached && cached.expires > Date.now()) return structuredClone(cached);
    const deadline = AbortSignal.timeout(config.timeoutMs);
    try {
      const response = await fetcher(new URL(path, config.baseUrl), { method: "GET", headers: { Accept: "application/json" },
        cache: "no-store", redirect: "manual", signal: signal ? AbortSignal.any([signal, deadline]) : deadline });
      if (response.status === 404) { await response.body?.cancel(); return { value: null, fetchedAt: new Date().toISOString() }; }
      if (response.status === 403) throw new FineliError("FINELI_FORBIDDEN", 502,
        { reason: "HTTP_STATUS", upstreamStatus: 403, resource, ...await inspectDenial(response) });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new FineliError(response.status === 429 ? "FINELI_RATE_LIMIT" : "FINELI_UPSTREAM",
          response.status === 429 ? 429 : 502, { reason: "HTTP_STATUS", upstreamStatus: response.status, resource });
      }
      if (!response.headers.get("content-type")?.includes("json")) {
        await response.body?.cancel(); throw new FineliError("FINELI_FORMAT", 502, { reason: "CONTENT_TYPE" });
      }
      let value: unknown;
      try { value = await response.json(); } catch { throw new FineliError("FINELI_FORMAT", 502, { reason: "JSON" }); }
      const result = { value, fetchedAt: new Date().toISOString(), expires: Date.now() + ttl };
      // Cache only structurally valid raw contracts, not HTML or changed API envelopes.
      if (path === "components" ? !validFineliComponents(value) : path.startsWith("foods?")
        ? !Array.isArray(value) || value.slice(0, config.maxResults).some(item => !mapFineliFood(item, result.fetchedAt))
        : value !== null && !mapFineliFood(value, result.fetchedAt)) throw new FineliError("FINELI_FORMAT", 502, { reason: "CONTRACT" });
      cache.delete(path); cache.set(path, result);
      while (cache.size > config.maxCacheEntries) cache.delete(cache.keys().next().value!);
      return structuredClone(result);
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (deadline.aborted) throw new FineliError("FINELI_TIMEOUT", 504, { reason: "TIMEOUT" });
      if (error instanceof FineliError) throw error;
      const code = error instanceof Error ? (error.cause as { code?: string } | undefined)?.code : undefined;
      throw new FineliError("FINELI_UPSTREAM", 502, { reason: "NETWORK",
        ...(["ENOTFOUND", "EAI_AGAIN", "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT"].includes(code || "") ? { networkCode: code } : {}) });
    }
  }
  async function checked(path: string, signal?: AbortSignal) {
    const [components, response] = await Promise.all([load("components", signal, config.componentsCacheMs), load(path, signal)]);
    if (!validFineliComponents(components.value)) throw new FineliError("FINELI_FORMAT", 502, { reason: "UNITS" });
    return response;
  }
  return {
    async search(query, signal) {
      const q = query.trim();
      if (q.length < 2) return { products: [], truncated: false };
      const result = await checked(`foods?${new URLSearchParams({ q })}`, signal);
      if (!Array.isArray(result.value)) throw new FineliError("FINELI_FORMAT", 502, { reason: "SEARCH" });
      const rows = result.value.slice(0, config.maxResults);
      const products = rows.map(item => mapFineliFood(item, result.fetchedAt));
      if (products.some(item => item === null)) throw new FineliError("FINELI_FORMAT", 502, { reason: "FOOD" });
      return { products: products as Product[], truncated: result.value.length > config.maxResults };
    },
    async get(id, signal) {
      if (!/^fineli:[1-9]\d{0,8}$/.test(id)) return null;
      const result = await checked(`foods/${id.slice(7)}`, signal);
      if (result.value === null) return null;
      const product = mapFineliFood(result.value, result.fetchedAt);
      if (!product || product.id !== id) throw new FineliError("FINELI_FORMAT", 502, { reason: "FOOD_ID" });
      return product;
    },
  };
}
export const fineliProvider = createFineliProvider();
