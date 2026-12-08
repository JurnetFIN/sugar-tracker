<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Select from "primevue/select";
import Checkbox from "primevue/checkbox";
import Message from "primevue/message";
import Skeleton from "primevue/skeleton";
import Dialog from "primevue/dialog";
import type { CatalogLanguage, CatalogProduct } from "../../backend/models/catalog";
import { activeOffer, comparablePrice, localizedName } from "../../backend/models/catalog";
import { useCatalog } from "../composables/useCatalog";
import { useFormat } from "../composables/useFormat";
import ProductFacts from "../components/ProductFacts.vue";
import ProductPrice from "../components/ProductPrice.vue";
const props = defineProps<{ defaultStoreId: string }>();
const { t, locale } = useI18n(); const { money, date } = useFormat();
const { query, storeId, offset, limit, page, loading, error, search, go } = useCatalog(locale, props.defaultStoreId);
const brand = ref(""); const category = ref(""); const offersOnly = ref(false); const availability = ref("all"); const sort = ref("name");
const selected = ref<CatalogProduct[]>([]); const showComparison = ref(false); const brokenImages = ref(new Set<string>());
const now = ref(Date.now()); const clock = setInterval(() => { now.value = Date.now(); }, 30000);
onScopeDispose(() => clearInterval(clock));
const name = (product: CatalogProduct) => localizedName(product.name, locale.value as CatalogLanguage) || t("common.unknown");
const categoryName = (product: CatalogProduct) => localizedName(product.category, locale.value as CatalogLanguage);
const products = computed(() => page.value?.products || []);
const brands = computed(() => [{ label: t("common.all"), value: "" }, ...[...new Set(products.value.map(p => p.brand).filter(Boolean))].sort().map(value => ({ label: value!, value }))]);
const categories = computed(() => [{ label: t("common.all"), value: "" }, ...[...new Set(products.value.map(categoryName).filter(Boolean))].sort().map(value => ({ label: value!, value }))]);
const sorts = computed(() => ["name", "priceAsc", "priceDesc", "unitAsc"].map(value => ({ label: t(`catalog.${value}`), value })));
const availabilities = computed(() => [{ label: t("common.all"), value: "all" }, { label: t("catalog.storeAvailable"), value: "store" }, { label: t("catalog.onlineAvailable"), value: "online" }]);
function compareNumbers(a: number | null, b: number | null, descending = false) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  return descending ? b - a : a - b;
}
const visibleProducts = computed(() => products.value.filter(p =>
  (!brand.value || p.brand === brand.value) && (!category.value || categoryName(p) === category.value)
  && (!offersOnly.value || activeOffer(p, now.value))
  && (availability.value === "all" || p.availability[availability.value as "online" | "store"] === true))
  .sort((a, b) => {
    if (sort.value === "name") return name(a).localeCompare(name(b), locale.value);
    const ap = comparablePrice(a, now.value), bp = comparablePrice(b, now.value);
    if (sort.value === "unitAsc") {
      const unitOrder = (ap.unit || "\uffff").localeCompare(bp.unit || "\uffff", locale.value);
      if (unitOrder) return unitOrder;
      return ap.unit && bp.unit ? compareNumbers(ap.unitPrice, bp.unitPrice) : name(a).localeCompare(name(b), locale.value);
    }
    return compareNumbers(ap.amount, bp.amount, sort.value === "priceDesc");
  }));
function resetFilters() { brand.value = ""; category.value = ""; offersOnly.value = false; availability.value = "all"; }
watch([query, storeId], () => { selected.value = []; showComparison.value = false; resetFilters(); });
watch(locale, () => { brand.value = ""; category.value = ""; });
watch(page, () => { resetFilters(); brokenImages.value = new Set(); });
function toggle(product: CatalogProduct) {
  const key = `${product.storeId}:${product.id}`;
  const found = selected.value.some(p => `${p.storeId}:${p.id}` === key);
  if (found) selected.value = selected.value.filter(p => `${p.storeId}:${p.id}` !== key);
  else if (selected.value.length < 4) selected.value.push(product);
}
const isSelected = (product: CatalogProduct) => selected.value.some(p => p.id === product.id && p.storeId === product.storeId);
const validStore = computed(() => /^[A-Za-z0-9_-]{1,30}$/.test(storeId.value));
</script>
<template>
  <div class="stack">
    <header class="page-heading"><h1>{{ t('catalog.title') }}</h1><p class="muted">{{ t('catalog.description') }}</p></header>
    <form class="search-form" @submit.prevent="search">
      <label class="query-field" for="catalog-query">{{ t('catalog.query') }}<InputText id="catalog-query" v-model="query" :placeholder="t('catalog.placeholder')" :maxlength="100" autocomplete="off" /></label>
      <label for="catalog-store">{{ t('catalog.store') }}<InputText id="catalog-store" v-model="storeId" :maxlength="30" :invalid="!validStore" aria-describedby="store-hint" /></label>
      <Button type="submit" :label="t('common.search')" :disabled="query.trim().length < 2 || !validStore || loading" />
    </form>
    <p id="store-hint" class="hint">{{ validStore ? t('catalog.storeHint') : t('catalog.storeInvalid') }} {{ t('catalog.pageChanged') }}</p>
    <div v-if="page?.products.length" class="filters">
      <label for="brand">{{ t('catalog.brand') }}<Select input-id="brand" :aria-label="t('catalog.brand')" v-model="brand" :placeholder="t('common.all')" :options="brands" option-label="label" option-value="value" /></label>
      <label for="category">{{ t('catalog.category') }}<Select input-id="category" :aria-label="t('catalog.category')" v-model="category" :placeholder="t('common.all')" :options="categories" option-label="label" option-value="value" /></label>
      <label for="sort">{{ t('catalog.sort') }}<Select input-id="sort" :aria-label="t('catalog.sort')" v-model="sort" :options="sorts" option-label="label" option-value="value" /></label>
      <label for="availability">{{ t('catalog.availability') }}<Select input-id="availability" :aria-label="t('catalog.availability')" v-model="availability" :options="availabilities" option-label="label" option-value="value" /></label>
      <label class="check" for="offers"><Checkbox input-id="offers" v-model="offersOnly" binary />{{ t('catalog.offers') }}</label>
      <p class="hint">{{ t('catalog.pageScope') }} {{ sort === 'unitAsc' ? t('catalog.unitSortNote') : '' }}</p>
    </div>
    <Message v-if="error" severity="error" :closable="false"><div class="row"><span>{{ t(error) }}</span><Button :label="t('common.retry')" severity="secondary" @click="search" /></div></Message>
    <section v-if="loading" class="stack" role="status" :aria-label="t('common.loading')"><span>{{ t('common.loading') }}</span><Skeleton v-for="i in 4" :key="i" height="6rem" /></section>
    <p v-else-if="!page && !error" class="state">{{ t('catalog.initial') }}</p>
    <template v-else-if="page && !error">
      <div class="row between"><p role="status">{{ t('catalog.results', { count: page?.products.length || 0 }) }}<small v-if="page?.total !== undefined"> · {{ t('catalog.total', { count: page?.total }) }}</small></p><small>{{ t('catalog.updated', { date: date(page?.fetchedAt, true) }) }}</small></div>
      <p v-if="!page?.products.length" class="state">{{ t('catalog.empty') }}</p>
      <p v-else-if="!visibleProducts.length" class="state">{{ t('catalog.noFiltered') }}</p>
      <section v-else :aria-label="t('catalog.results', { count: visibleProducts.length })">
        <div class="results-header" aria-hidden="true"><span>{{ t('catalog.name') }}</span><span>{{ t('catalog.price') }} / {{ t('catalog.offer') }}</span><span>{{ t('catalog.unitPrice') }}</span><span>{{ t('catalog.availability') }}</span></div>
        <article v-for="product in visibleProducts" :key="`${product.storeId}:${product.id}`" class="product-row">
          <div class="product-identity">
            <img v-if="product.image && !brokenImages.has(product.id)" class="product-image" :src="product.image" :alt="name(product)" loading="lazy" decoding="async" referrerpolicy="no-referrer" @error="brokenImages.add(product.id)" />
            <span v-else class="product-image image-missing">{{ t('catalog.imageMissing') }}</span>
            <div class="stack"><h2 class="product-name">{{ name(product) }}</h2><small>{{ product.brand || t('common.unknown') }}{{ product.measurements ? ` · ${product.measurements}` : '' }}</small>
              <Button :label="t('catalog.compare')" severity="secondary" size="small" :aria-pressed="isSelected(product)" :disabled="!isSelected(product) && selected.length >= 4" @click="toggle(product)" />
            </div>
          </div>
          <ProductPrice :product="product" :now="now" />
          <div class="product-prices"><span class="mobile-label">{{ t('catalog.unitPrice') }}</span><span class="numeric">{{ money(product.normal.unitPrice) }}{{ product.normal.unit ? ` / ${product.normal.unit}` : '' }}</span><small v-if="!product.normal.unit" class="hint">{{ t('catalog.unitUnknown') }}</small></div>
          <div class="availability-info"><div><span>{{ t('catalog.storeStock') }}: {{ t(product.availability.store === null ? 'common.unknown' : product.availability.store ? 'common.yes' : 'common.no') }}</span></div><small>{{ t('catalog.onlineStock') }}: {{ t(product.availability.online === null ? 'common.unknown' : product.availability.online ? 'common.yes' : 'common.no') }}</small></div>
          <details class="product-details"><summary>{{ t('common.details') }}</summary><ProductFacts :product="product" /></details>
        </article>
      </section>
      <nav class="pagination" :aria-label="t('catalog.range', { page: offset / limit + 1 })"><Button :label="t('catalog.previous')" severity="secondary" :disabled="!offset || loading" @click="go(offset - limit)" /><span>{{ t('catalog.range', { page: offset / limit + 1 }) }}</span><Button :label="t('catalog.next')" severity="secondary" :disabled="!page?.hasMore || offset >= 10000 - limit || loading" @click="go(offset + limit)" /></nav>
    </template>
    <div v-if="selected.length" class="comparison-bar"><span>{{ t('catalog.selected', { count: selected.length }) }}</span><div class="row"><Button :label="t('catalog.compare')" :disabled="selected.length < 2" @click="showComparison = true" /><Button :label="t('common.clear')" severity="secondary" @click="selected = []" /></div><small>{{ t('catalog.compareLimit') }}</small></div>
    <p class="hint">{{ t('catalog.providerNote') }}</p>
    <Dialog v-model:visible="showComparison" modal :header="t('catalog.comparison')" class="dialog-wide">
      <div class="stack"><p>{{ t('catalog.comparisonHint') }}</p><div class="comparison-products"><article v-for="product in selected" :key="`${product.storeId}:${product.id}`" class="stack"><h2>{{ name(product) }}</h2><ProductPrice :product="product" :now="now" /><ProductFacts :product="product" /><Button :label="t('common.remove')" severity="secondary" @click="toggle(product)" /></article></div></div>
    </Dialog>
  </div>
</template>
