import { describe, expect, it, vi } from "vitest";
import { CatalogError, createCatalogService, searchUrl } from "../../backend/integrations/kruoka/service";
import { kruokaConfig } from "../../backend/integrations/kruoka/config";
import { productRow } from "../fixtures/kruoka";
const query = { query: "kola & lime/0", storeId: "N106", language: "fi" as const, offset: 0, limit: 1 };
describe("K-Ruoka service boundary", () => {
  it("encodes path/search values and passes pagination and store parameters", () => {
    const url = searchUrl(query); expect(url.pathname.endsWith("kola%20%26%20lime%2F0")).toBe(true);
    expect(url.searchParams.get("storeId")).toBe("N106"); expect(url.searchParams.get("limit")).toBe("1");
  });
  it("maps responses, caches identical requests and separates stores/languages/pages", async () => {
    const fetcher = vi.fn(async () => Response.json({ result: [productRow()] })); const service = createCatalogService(fetcher);
    const first = await service(query); expect(first.products[0].normal.amount).toBe(2.5); expect(first.hasMore).toBe(true);
    first.products[0].normal.amount = 0;
    expect((await service(query)).products[0].normal.amount).toBe(2.5); expect(fetcher).toHaveBeenCalledTimes(1);
    await service({ ...query, storeId: "N107" }); await service({ ...query, language: "en" }); await service({ ...query, offset: 1 });
    expect(fetcher).toHaveBeenCalledTimes(4);
  });
  it("uses upstream POST with the search parameters in the URL and no invented body", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ result: [productRow()] }));
    await createCatalogService(fetcher)(query);
    expect(fetcher).toHaveBeenCalledWith(searchUrl(query).href, expect.objectContaining({ method: "POST", cache: "no-store" }));
    expect(fetcher.mock.calls[0][1]?.body).toBeUndefined();
  });
  it("returns genuine empty results without replacing them with fictional products", async () => {
    const service = createCatalogService(async () => Response.json({ result: [] }));
    expect(await service(query)).toMatchObject({ products: [], hasMore: false });
  });
  it("rejects unexpected envelopes and unusable rows", async () => {
    for (const response of [{}, { result: null }, { result: [{}] }]) {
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
  it("releases a denied response body without reading or logging it", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("denied")); }, cancel });
    const service = createCatalogService(async () => new Response(body, { status: 403 }));
    await expect(service(query)).rejects.toMatchObject({ code: "UPSTREAM_FORBIDDEN" });
    expect(cancel).toHaveBeenCalledOnce();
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
    const original = kruokaConfig.timeoutMs; kruokaConfig.timeoutMs = 5;
    try {
      const service = createCatalogService(async (_url, options) => new Promise((_resolve, reject) => {
        options!.signal!.addEventListener("abort", () => reject(options!.signal!.reason));
      }));
      await expect(service(query)).rejects.toMatchObject({ code: "TIMEOUT", status: 504 });
    } finally { kruokaConfig.timeoutMs = original; }
  });
});
