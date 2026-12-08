<script setup lang="ts">
import { computed, ref } from "vue"; import { useI18n } from "vue-i18n";
import Select from "primevue/select"; import InputNumber from "primevue/inputnumber"; import Message from "primevue/message"; import Button from "primevue/button";
import type { Product } from "../../backend/models/types"; import { foodNutrition } from "../../backend/calculations";
import { useResource } from "../composables/useResource"; import { useFormat } from "../composables/useFormat";
const { t, locale } = useI18n(); const { number, exampleName } = useFormat();
const products = useResource<{ products: Product[] }>("products"); const ids = ref(["demo-yogurt", "demo-oats"]); const quantities = ref<Array<number | null>>([100, 100]);
const options = computed(() => (products.data.value?.products || []).map(p => ({ label: exampleName(p), value: p.id })));
const selected = computed(() => ids.value.map(id => products.data.value?.products.find(p => p.id === id)));
function nutrition(index: number) { const product = selected.value[index]; const quantity = quantities.value[index]; return product && quantity && quantity > 0 && quantity <= 100000 ? foodNutrition(product, quantity, product.unit) : null; }
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t('labels.title') }}</h1><p>{{ t('labels.description') }}</p></header><Message severity="warn" :closable="false">{{ t('diary.demo') }}</Message>
    <p v-if="products.loading.value" role="status">{{ t('common.loading') }}</p><Message v-else-if="products.error.value" severity="error" :closable="false"><div class="row">{{ t(products.error.value) }}<Button :label="t('common.retry')" @click="products.reload" /></div></Message>
    <template v-else><Message v-if="selected[0] && selected[1] && selected[0].unit !== selected[1].unit" severity="info" :closable="false">{{ t('labels.different') }}</Message><div class="two-columns"><section v-for="(_, index) in ids" :key="index" class="panel stack"><label :for="`label-product-${index}`">{{ t('labels.product', { index: index + 1 }) }}<Select :input-id="`label-product-${index}`" :aria-label="t('labels.product', { index: index + 1 })" v-model="ids[index]" :options="options" option-label="label" option-value="value" /></label>
      <template v-if="selected[index]"><p>{{ t('labels.per100', { unit: selected[index]!.unit }) }}: <strong>{{ number(selected[index]!.sugarPer100, 'g') }}</strong></p><label :for="`portion-${index}`">{{ t('labels.portion', { index: index + 1, unit: selected[index]!.unit }) }}<InputNumber :input-id="`portion-${index}`" v-model="quantities[index]" :min="0.01" :max="100000" :max-fraction-digits="2" :locale="locale" /></label><dl class="facts"><div><dt>{{ t('diary.sugars') }}</dt><dd>{{ number(nutrition(index)?.sugar, 'g') }}</dd></div><div><dt>{{ t('diary.energy') }}</dt><dd>{{ number(nutrition(index)?.foodEnergy, 'kcal') }}</dd></div><div><dt>{{ t('diary.sugarEnergy') }}</dt><dd>{{ number(nutrition(index)?.sugarEnergy, 'kcal') }}</dd></div></dl><p>{{ t('diary.teaspoons', { value: number(nutrition(index)?.teaspoons) }) }}</p></template>
    </section></div></template><p class="hint">{{ t('labels.note') }}</p></div>
</template>
