<script setup lang="ts">
import { ref } from "vue"; import { useI18n } from "vue-i18n";
import InputNumber from "primevue/inputnumber"; import Button from "primevue/button";
import type { Product } from "../../backend/models/types"; import { foodNutrition } from "../../backend/calculations";
import { useFormat } from "../composables/useFormat";
import FineliSearch from "../components/FineliSearch.vue"; import FineliAttribution from "../components/FineliAttribution.vue";
const { t, locale } = useI18n(); const { number, productName, date } = useFormat();
const selected = ref<Product[]>([]); const quantities = ref<Record<string, number | null>>({});
function add(product: Product) {
  if (selected.value.length < 2 && !selected.value.some(item => item.id === product.id)) {
    selected.value.push(product); quantities.value[product.id] = 100;
  }
}
function nutrition(product: Product) {
  const quantity = quantities.value[product.id];
  return quantity && quantity > 0 && quantity <= 100000 ? foodNutrition(product, quantity, product.unit) : null;
}
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t('fineli.title') }}</h1><p>{{ t('fineli.description') }}</p></header>
    <FineliAttribution /><FineliSearch input-id="nutrition-query" :selected-ids="selected.map(item => item.id)" :disabled="selected.length >= 2" @select="add" />
    <section v-if="selected.length" class="stack"><div class="row between"><h2>{{ t('labels.title') }}</h2><Button :label="t('common.clear')" severity="secondary" @click="selected = []" /></div><p class="hint">{{ t('fineli.compareLimit') }}</p>
      <div class="two-columns"><article v-for="product in selected" :key="product.id" class="panel stack"><h3>{{ productName(product) }}</h3>
        <p>{{ t('fineli.sugar100') }}: <strong>{{ number(product.sugarPer100, 'g') }}</strong></p><p>{{ t('fineli.energy100') }}: {{ number(product.energyPer100, 'kcal') }}</p>
        <label :for="`portion-${product.id}`">{{ t('diary.quantity', { unit: product.unit }) }}<InputNumber :input-id="`portion-${product.id}`" v-model="quantities[product.id]" :min="0.01" :max="100000" :max-fraction-digits="2" :locale="locale" /></label>
        <dl class="facts"><div><dt>{{ t('diary.sugars') }}</dt><dd>{{ number(nutrition(product)?.sugar, 'g') }}</dd></div><div><dt>{{ t('diary.energy') }}</dt><dd>{{ number(nutrition(product)?.foodEnergy, 'kcal') }}</dd></div><div><dt>{{ t('diary.sugarEnergy') }}</dt><dd>{{ number(nutrition(product)?.sugarEnergy, 'kcal') }}</dd></div></dl>
        <p>{{ t('diary.teaspoons', { value: number(nutrition(product)?.teaspoons) }) }}</p><small>{{ product.source }}</small><small v-if="product.fetchedAt">{{ t('catalog.updated', { date: date(product.fetchedAt, true) }) }}</small><a v-if="product.sourceUrl" :href="product.sourceUrl" target="_blank" rel="noreferrer">{{ t('fineli.sourceRecord') }}</a>
        <Button :label="t('common.remove')" severity="secondary" @click="selected = selected.filter(item => item.id !== product.id)" />
      </article></div>
    </section><p class="hint">{{ t('labels.note') }}</p>
  </div>
</template>
