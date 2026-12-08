import { onScopeDispose, ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from "vue";
import { api, errorKey } from "../lib/http";
export function useResource<T>(path: MaybeRefOrGetter<string>) {
  const data = shallowRef<T>(); const loading = ref(false); const error = ref("");
  let controller: AbortController | undefined;
  async function reload() {
    controller?.abort(); const current = controller = new AbortController();
    loading.value = true; error.value = "";
    try { const result = await api<T>(toValue(path), "GET", undefined, current.signal); if (!current.signal.aborted) data.value = result; }
    catch (failure) { if (!current.signal.aborted) error.value = errorKey(failure); }
    finally { if (!current.signal.aborted) loading.value = false; }
  }
  watch(() => toValue(path), reload, { immediate: true });
  onScopeDispose(() => controller?.abort());
  return { data, loading, error, reload };
}
