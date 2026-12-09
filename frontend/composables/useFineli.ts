import { onScopeDispose, ref, shallowRef, watch } from "vue";
import type { Product } from "../../backend/models/types";
import { api, errorKey } from "../lib/http";
export function useFineli() {
  const query = ref(""); const products = shallowRef<Product[]>([]); const loading = ref(false);
  const selecting = ref(false); const error = ref(""); const searched = ref(false); const truncated = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let searchController: AbortController | undefined, detailController: AbortController | undefined;
  async function search() {
    clearTimeout(timer); searchController?.abort(); error.value = "";
    if (query.value.trim().length < 2) { products.value = []; searched.value = false; loading.value = false; return; }
    const request = searchController = new AbortController(); loading.value = true; searched.value = true;
    try {
      const result = await api<{ products: Product[]; truncated: boolean }>(`products?q=${encodeURIComponent(query.value.trim())}`, "GET", undefined, request.signal);
      if (!request.signal.aborted) { products.value = result.products; truncated.value = result.truncated; }
    } catch (failure) { if (!request.signal.aborted) error.value = errorKey(failure); }
    finally { if (!request.signal.aborted) loading.value = false; }
  }
  async function select(product: Product) {
    detailController?.abort(); const request = detailController = new AbortController(); selecting.value = true; error.value = "";
    try {
      const detail = await api<Product>(`products/${encodeURIComponent(product.id)}`, "GET", undefined, request.signal);
      return request.signal.aborted ? undefined : detail;
    } catch (failure) { if (!request.signal.aborted) error.value = errorKey(failure); }
    finally { if (!request.signal.aborted) selecting.value = false; }
  }
  watch(query, () => {
    searchController?.abort(); detailController?.abort(); clearTimeout(timer);
    products.value = []; searched.value = false; loading.value = false; selecting.value = false; error.value = ""; truncated.value = false;
    timer = setTimeout(search, 400);
  }, { flush: "sync" });
  onScopeDispose(() => { clearTimeout(timer); searchController?.abort(); detailController?.abort(); });
  return { query, products, loading, selecting, error, searched, truncated, search, select };
}
