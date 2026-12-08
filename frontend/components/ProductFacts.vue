<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { CatalogLanguage, CatalogProduct } from "../../backend/models/catalog";
import { localizedName } from "../../backend/models/catalog";
defineProps<{ product: CatalogProduct }>();
const { t, locale } = useI18n();
const available = (value: boolean | null) => t(value === null ? "common.unknown" : value ? "common.yes" : "common.no");
</script>
<template>
  <dl class="facts">
    <div><dt>{{ t('catalog.id') }}</dt><dd>{{ product.id }}</dd></div>
    <div><dt>{{ t('catalog.ean') }}</dt><dd>{{ product.ean || t('common.unknown') }}</dd></div>
    <div><dt>{{ t('catalog.size') }}</dt><dd>{{ product.measurements || t('common.unknown') }}</dd></div>
    <div><dt>{{ t('catalog.category') }}</dt><dd>{{ localizedName(product.category, locale as CatalogLanguage) || t('common.unknown') }}</dd></div>
    <div><dt>{{ t('catalog.origin') }}</dt><dd>{{ localizedName(product.origin, locale as CatalogLanguage) || t('common.unknown') }}</dd></div>
    <div><dt>{{ t('catalog.store') }}</dt><dd>{{ product.storeId }}</dd></div>
    <div><dt>{{ t('catalog.storeStock') }}</dt><dd>{{ available(product.availability.store) }}</dd></div>
    <div><dt>{{ t('catalog.onlineStock') }}</dt><dd>{{ available(product.availability.online) }}</dd></div>
    <div><dt>{{ t('catalog.component') }}</dt><dd>{{ product.priceComponent || t('common.unknown') }}</dd></div>
    <div v-if="product.offer?.type"><dt>{{ t('catalog.type') }}</dt><dd>{{ product.offer.type }}</dd></div>
  </dl>
  <p class="hint">{{ t('catalog.componentNote') }}</p>
  <p v-if="product.offer" class="hint">{{ t('catalog.conditions') }}</p>
</template>
