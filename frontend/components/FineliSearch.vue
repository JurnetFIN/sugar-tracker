<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button"; import InputText from "primevue/inputtext";
import DataTable, { type DataTableRowSelectEvent } from "primevue/datatable"; import Column from "primevue/column"; import Message from "primevue/message";
import type { Product } from "../../backend/models/types";
import { useFineli } from "../composables/useFineli";
import { useFormat } from "../composables/useFormat";
const props = withDefaults(defineProps<{ inputId: string; selectedIds?: string[]; disabled?: boolean }>(), { selectedIds: () => [], disabled: false });
const emit = defineEmits<{ select: [product: Product]; clear: [] }>();
const { t } = useI18n(); const { number, productName } = useFormat();
const { query, products, loading, selecting, error, searched, truncated, search, select } = useFineli();
const rows = computed(() => products.value.map(product => ({ ...product, label: productName(product),
  sugarText: number(product.sugarPer100, "g"), energyText: number(product.energyPer100, "kcal") })));
const picked = ref<Product | null>(null);
watch(query, () => { picked.value = null; emit("clear"); });
watch(() => props.selectedIds, ids => { if (picked.value && !ids.includes(picked.value.id)) picked.value = null; });
async function choose(event: DataTableRowSelectEvent) {
  if (props.disabled || props.selectedIds.includes(event.data.id)) return;
  const result = await select(event.data as Product); if (result) emit("select", result); else picked.value = null;
}
</script>
<template>
  <div class="stack">
    <form class="row" @submit.prevent="search"><label class="fineli-query" :for="inputId">{{ t('fineli.query') }}<InputText :id="inputId" v-model="query" :maxlength="100" :disabled="props.disabled" :placeholder="t('fineli.placeholder')" autocomplete="off" /></label><Button type="submit" :label="t('common.search')" :disabled="props.disabled || query.trim().length < 2 || loading" /></form>
    <Message v-if="error" severity="error" :closable="false"><div class="row"><span>{{ t(error) }}</span><Button :label="t('common.retry')" severity="secondary" @click="search" /></div></Message>
    <p v-if="loading" role="status">{{ t('common.loading') }}</p>
    <p v-else-if="!searched && !error" class="hint">{{ t('fineli.initial') }}</p>
    <p v-else-if="props.disabled" class="hint">{{ t('fineli.compareLimit') }}</p>
    <template v-else-if="!error">
      <p v-if="products.length" class="hint">{{ products[0]?.source }}</p>
      <p v-if="truncated" class="hint">{{ t('fineli.truncated', { count: products.length }) }}</p>
      <DataTable v-model:selection="picked" class="fineli-table" :value="rows" data-key="id" selection-mode="single" paginator :rows="10" :rows-per-page-options="[10, 25, 50]" :always-show-paginator="rows.length > 10" removable-sort @row-select="choose">
        <template #empty>{{ t('fineli.empty') }}</template>
        <Column selection-mode="single" header-class="fineli-choice" body-class="fineli-choice" />
        <Column field="label" :header="t('fineli.food')" sortable header-class="fineli-name" body-class="fineli-name" />
        <Column field="sugarText" :header="t('fineli.sugar100')" header-class="fineli-nutrient" body-class="fineli-nutrient" />
        <Column field="energyText" :header="t('fineli.energy100')" header-class="fineli-nutrient" body-class="fineli-nutrient" />
      </DataTable>
    </template>
    <p v-if="selecting" role="status">{{ t('fineli.loadingFood') }}</p>
  </div>
</template>
