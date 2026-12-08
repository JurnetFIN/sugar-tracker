import { onScopeDispose, ref, shallowRef, watch, type Ref } from "vue";
import type { CatalogLanguage, CatalogPage } from "../../backend/models/catalog";
import { api, errorKey } from "../lib/http";
export function useCatalog(language: Ref<string>, defaultStoreId: string) {
  const query = ref(""); const storeId = ref(defaultStoreId); const offset = ref(0); const limit = 24;
  const page = shallowRef<CatalogPage>(); const loading = ref(false); const error = ref("");
  let timer: ReturnType<typeof setTimeout> | undefined; let controller: AbortController | undefined;
  let sequence = 0;
  async function search() {
    clearTimeout(timer); controller?.abort(); const current = ++sequence;
    error.value = "";
    if (query.value.trim().length < 2 || !/^[A-Za-z0-9_-]{1,30}$/.test(storeId.value)) {
      page.value = undefined; loading.value = false; return;
    }
    const request = controller = new AbortController(); loading.value = true;
    const params = new URLSearchParams({ q: query.value.trim(), storeId: storeId.value,
      language: language.value as CatalogLanguage, offset: String(offset.value), limit: String(limit) });
    try {
      const result = await api<CatalogPage>(`catalog/products?${params}`, "GET", undefined, request.signal);
      if (current === sequence && !request.signal.aborted) page.value = result;
    } catch (failure) { if (current === sequence && !request.signal.aborted) error.value = errorKey(failure); }
    finally { if (current === sequence) loading.value = false; }
  }
  watch([query, storeId, language], () => {
    controller?.abort(); sequence++; clearTimeout(timer); page.value = undefined; error.value = ""; loading.value = false;
    offset.value = 0; timer = setTimeout(search, 400);
  }, { flush: "sync" });
  function go(nextOffset: number) { offset.value = Math.max(0, nextOffset); page.value = undefined; void search(); }
  onScopeDispose(() => { clearTimeout(timer); controller?.abort(); sequence++; });
  return { query, storeId, offset, limit, page, loading, error, search, go };
}
