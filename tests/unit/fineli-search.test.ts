import { afterEach, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { useFineli } from "../../frontend/composables/useFineli";
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
it("debounces Fineli search and suppresses aborted late results", async () => {
  vi.useFakeTimers();
  const calls: { signal: AbortSignal; resolve: (value: Response) => void }[] = [];
  vi.stubGlobal("fetch", vi.fn((_url, options) => new Promise<Response>(resolve => calls.push({ signal: options.signal, resolve }))));
  const scope = effectScope(), search = scope.run(() => useFineli())!;
  search.query.value = "om"; await vi.advanceTimersByTimeAsync(399); expect(calls).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(1); expect(calls).toHaveLength(1);
  search.query.value = "omena"; expect(calls[0].signal.aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(400);
  calls[1].resolve(Response.json({ data: { products: [], truncated: false } })); await vi.advanceTimersByTimeAsync(0);
  calls[0].resolve(Response.json({ data: { products: [{ id: "stale" }], truncated: true } })); await vi.advanceTimersByTimeAsync(0);
  expect(search.products.value).toEqual([]); expect(search.truncated.value).toBe(false); scope.stop();
});
