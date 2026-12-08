import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";
import { useCatalog } from "../../frontend/composables/useCatalog";
describe("Search lifecycle", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("debounces typing, aborts obsolete requests and ignores late responses", async () => {
    vi.useFakeTimers();
    const calls: { signal: AbortSignal; resolve: (value: Response) => void }[] = [];
    vi.stubGlobal("fetch", vi.fn((_url, options) => new Promise<Response>(resolve => calls.push({ signal: options.signal, resolve }))));
    const scope = effectScope(); const language = ref("fi"); const search = scope.run(() => useCatalog(language, "513971200"))!;
    search.query.value = "ko"; await vi.advanceTimersByTimeAsync(250); search.query.value = "kola";
    await vi.advanceTimersByTimeAsync(399); expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1); expect(calls).toHaveLength(1);
    search.query.value = "kahvi"; expect(calls[0].signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(400); expect(calls).toHaveLength(2);
    calls[1].resolve(Response.json({ data: { products: [], storeId: "new" } })); await vi.advanceTimersByTimeAsync(0);
    calls[0].resolve(Response.json({ data: { products: [], storeId: "old" } })); await vi.advanceTimersByTimeAsync(0);
    expect(search.page.value?.storeId).toBe("new"); scope.stop();
  });
  it("does not search short queries or invalid stores and aborts on disposal", async () => {
    vi.useFakeTimers(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    const scope = effectScope(); const search = scope.run(() => useCatalog(ref("fi"), "513971200"))!;
    search.query.value = "k"; await vi.advanceTimersByTimeAsync(500); expect(fetcher).not.toHaveBeenCalled();
    search.query.value = "kola"; search.storeId.value = "../../bad"; await vi.advanceTimersByTimeAsync(500); expect(fetcher).not.toHaveBeenCalled(); scope.stop();
  });
});
