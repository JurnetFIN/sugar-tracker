import { describe, expect, it, vi } from "vitest";
import { CatalogError, createCatalogService, searchUrl } from "../../backend/integrations/skaupat/service";
import { skaupatConfig } from "../../backend/integrations/skaupat/config";
import { productRow, searchResponse } from "../fixtures/skaupat";
const query = { query: "kola & lime/0", storeId: "513971200", language: "fi" as const, offset: 0, limit: 1 };
describe("S-kaupat service boundary", () => {
  it("encodes GraphQL variables, store, pagination and the supplied public query hash", () => {
    const url = searchUrl(query); expect(url.origin).toBe("https://api.s-kaupat.fi");
    expect(url.searchParams.get("operationName")).toBe("RemoteFilteredProducts");
    expect(JSON.parse(url.searchParams.get("variables")!)).toMatchObject({ queryString: query.query, storeId: query.storeId, from: 0, limit: 1 });
    expect(JSON.parse(url.searchParams.get("extensions")!)).toEqual({ persistedQuery: { version: 1, sha256Hash: skaupatConfig.queryHash } });
  });
  it("maps responses, caches identical requests and separates stores/languages/pages", async () => {
    const fetcher = vi.fn<typeof fetch>(async url => {
      const input = JSON.parse(new URL(String(url)).searchParams.get("variables")!);
      const response = searchResponse([productRow({ storeId: input.storeId })], 100, input.from, input.limit);
      response.data.store.id = input.storeId; return Response.json(response);
    }); const service = createCatalogService(fetcher);
    const first = await service(query); expect(first.products[0].normal.amount).toBe(4.99); expect(first.hasMore).toBe(true);
    first.products[0].normal.amount = 0;
    expect((await service(query)).products[0].normal.amount).toBe(4.99); expect(fetcher).toHaveBeenCalledTimes(1);
    await service({ ...query, storeId: "513971201" }); await service({ ...query, language: "en" }); await service({ ...query, offset: 1 });
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
  it("uses upstream GET and the requested language without browser credentials or a body", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json(searchResponse()));
    await createCatalogService(fetcher)(query);
    expect(fetcher).toHaveBeenCalledWith(searchUrl(query).href, expect.objectContaining({ method: "GET", cache: "no-store",
      headers: expect.objectContaining({ "Accept-Language": "fi", Origin: "https://www.s-kaupat.fi",
        "x-client-name": "skaupat-web", "x-client-version": skaupatConfig.clientVersion }) }));
    expect(fetcher.mock.calls[0][1]?.body).toBeUndefined();
    expect(fetcher.mock.calls[0][1]?.headers).not.toHaveProperty("Cookie");
  });
  it("returns genuine empty results without replacing them with fictional products", async () => {
    const service = createCatalogService(async () => Response.json(searchResponse([], 0)));
    expect(await service(query)).toMatchObject({ products: [], hasMore: false });
  });
  it("rejects unexpected envelopes and unusable rows", async () => {
    for (const response of [{}, { data: { store: null } }, searchResponse([{ product: {} } as ReturnType<typeof productRow>]),
      searchResponse([productRow({ id: " " })])]) {
      await expect(createCatalogService(async () => Response.json(response))(query)).rejects.toMatchObject({ code: "FORMAT" });
    }
  });
  it("reports HTML redirects and malformed JSON as format errors", async () => {
    await expect(createCatalogService(async () => new Response("<html>home</html>", { headers: { "content-type": "text/html" } }))(query)).rejects.toMatchObject({ code: "FORMAT" });
    await expect(createCatalogService(async () => new Response("{broken", { headers: { "content-type": "application/json" } }))(query)).rejects.toMatchObject({ code: "FORMAT" });
  });
  it("keeps provider failures and rate limits explicit", async () => {
    await expect(createCatalogService(async () => { throw new Error("network"); })(query)).rejects.toMatchObject({ code: "UPSTREAM" });
    await expect(createCatalogService(async () => new Response(null, { status: 429 }))(query)).rejects.toMatchObject({ code: "RATE_LIMIT", status: 429 });
  });
  it("distinguishes upstream HTTP denial from server DNS/network errors", async () => {
    await expect(createCatalogService(async () => new Response(null, { status: 403 }))(query)).rejects.toMatchObject({
      code: "UPSTREAM_FORBIDDEN", details: { reason: "HTTP_STATUS", upstreamStatus: 403 },
    });
    const cause = Object.assign(new Error("private network details"), { code: "ENOTFOUND" });
    await expect(createCatalogService(async () => { throw new TypeError("fetch failed", { cause }); })(query)).rejects.toMatchObject({
      code: "UPSTREAM", details: { reason: "NETWORK", networkCode: "ENOTFOUND" },
    });
  });
  it("does not leak arbitrary upstream error messages or codes", async () => {
    const service = createCatalogService(async () => { throw Object.assign(new Error("sensitive value"), { code: "sensitive value" }); });
    const error = await service(query).catch(failure => failure);
    expect(error).toBeInstanceOf(CatalogError);
    expect(JSON.stringify(error)).not.toContain("sensitive value");
  });
  it("releases a denied response stream after reading a prefix without exposing its text", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("denied")); }, cancel });
    const service = createCatalogService(async () => new Response(body, { status: 403 }));
    await expect(service(query)).rejects.toMatchObject({ code: "UPSTREAM_FORBIDDEN" });
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("distinguishes known denial response signatures without exposing arbitrary content", async () => {
    for (const [body, headers, expected] of [
      ["The request could not be satisfied. Generated by cloudfront. private content", { "content-type": "text/html", server: "CloudFront" }, "cloudfront_error"],
      ["Network request blocked by policy. private content", { "content-type": "text/plain" }, "network_policy"],
      ["private content", { "cf-mitigated": "challenge" }, "challenge"],
      [JSON.stringify({ errors: [{ message: "private content" }] }), { "content-type": "application/json" }, "graphql_error"],
    ] as const) {
      const error = await createCatalogService(async () => new Response(body, { status: 403, headers }))(query).catch(failure => failure);
      expect(error.details.denialKind).toBe(expected); expect(JSON.stringify(error)).not.toContain("private content");
    }
  });
  it("does not follow redirects into an HTML page or another host", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 302, headers: { location: "https://example.invalid/" } }));
    await expect(createCatalogService(fetcher)(query)).rejects.toMatchObject({
      code: "UPSTREAM", details: { reason: "REDIRECT", upstreamStatus: 302 },
    });
    expect(fetcher.mock.calls).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: "manual" }));
  });
  it("propagates request cancellation to the fetch signal", async () => {
    const controller = new AbortController(); let observed: AbortSignal | undefined;
    const service = createCatalogService(async (_url, options) => new Promise((_resolve, reject) => {
      observed = options?.signal as AbortSignal; observed.addEventListener("abort", () => reject(observed!.reason));
    }));
    const promise = service(query, controller.signal); controller.abort();
    await expect(promise).rejects.toBeDefined(); expect(observed?.aborted).toBe(true);
  });
  it("aborts timed out upstream HTTP requests", async () => {
    const original = skaupatConfig.timeoutMs; skaupatConfig.timeoutMs = 5;
    try {
      const service = createCatalogService(async (_url, options) => new Promise((_resolve, reject) => {
        options!.signal!.addEventListener("abort", () => reject(options!.signal!.reason));
      }));
      await expect(service(query)).rejects.toMatchObject({ code: "TIMEOUT", status: 504 });
    } finally { skaupatConfig.timeoutMs = original; }
  });
  it("uses the upstream total instead of guessing that a full last page has a next page", async () => {
    const page = await createCatalogService(async () => Response.json(searchResponse()))(query);
    expect(page).toMatchObject({ total: 1, hasMore: false });
  });
  it("handles GraphQL errors even when HTTP status is 200 and never caches them", async () => {
    const fetcher = vi.fn(async () => Response.json({ ...searchResponse(), errors: [{ message: "private upstream text" }] }));
    const service = createCatalogService(fetcher);
    for (let i = 0; i < 2; i++) await expect(service(query)).rejects.toMatchObject({ code: "UPSTREAM", details: { reason: "GRAPHQL" } });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("reports an expired persisted operation explicitly without guessing or retrying", async () => {
    const fetcher = vi.fn(async () => Response.json({ errors: [{ extensions: { code: "PERSISTED_QUERY_NOT_FOUND" } }] }));
    await expect(createCatalogService(fetcher)(query)).rejects.toMatchObject({ code: "QUERY_UNAVAILABLE", details: { reason: "PERSISTED_QUERY" } });
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("rejects store and pagination mismatches instead of showing incorrectly scoped data", async () => {
    const wrongStore = searchResponse(); wrongStore.data.store.id = "another-store";
    for (const response of [wrongStore, searchResponse([productRow()], 100, 24), searchResponse([productRow()], -1)]) {
      await expect(createCatalogService(async () => Response.json(response))(query)).rejects.toMatchObject({ code: "FORMAT" });
    }
  });
  it("omits global fallback products without inventing local prices or stock", async () => {
    const page = await createCatalogService(async () => Response.json(searchResponse([productRow({ isGlobalFallback: true })])))(query);
    expect(page.products).toEqual([]); expect(page.hasMore).toBe(false);
  });
});
