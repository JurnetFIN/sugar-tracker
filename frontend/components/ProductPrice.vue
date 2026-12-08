<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { CatalogProduct } from "../../backend/models/catalog";
import { activeOffer } from "../../backend/models/catalog";
import { computed } from "vue";
import { useFormat } from "../composables/useFormat";
const props = defineProps<{ product: CatalogProduct; now: number }>();
const { t } = useI18n(); const { money, number, date } = useFormat();
const offer = computed(() => activeOffer(props.product, props.now));
</script>
<template>
  <div class="product-prices">
    <div><span class="mobile-label">{{ t('catalog.price') }}</span><span class="price">{{ money(product.normal.amount) }}</span></div>
    <div v-if="offer" class="offer-pricing">
      <strong>{{ t(offer.membership === 'general' ? 'catalog.offer' : 'catalog.conditional') }}</strong>
      <span class="price offer-price">{{ money(offer.amount) }} <small v-if="offer.percentage !== null">{{ t('catalog.discount', { value: number(offer.percentage) }) }}</small></span>
      <small v-if="offer.unitPrice !== null">{{ t('catalog.unitPrice') }}: {{ money(offer.unitPrice) }}{{ offer.unit ? ` / ${offer.unit}` : '' }}</small>
      <small>{{ offer.endDate ? t('catalog.validUntil', { date: date(offer.endDate) }) : t('catalog.validityUnknown') }}</small>
    </div>
    <small v-if="product.deposit !== null && product.deposit > 0">{{ t('catalog.deposit') }}: {{ money(product.deposit) }}</small>
    <small v-if="product.approximatePrice">{{ t('catalog.approximatePrice') }}</small>
  </div>
</template>
