<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button";
import InputNumber from "primevue/inputnumber";
import Message from "primevue/message";
import { useConfirm } from "primevue/useconfirm";
import type { FoodEntry, Product } from "../../backend/models/types";
import { foodNutrition } from "../../backend/calculations";
import { useResource } from "../composables/useResource";
import { useFormat } from "../composables/useFormat";
import { api, errorKey, today } from "../lib/http";
import FineliSearch from "../components/FineliSearch.vue";
import FineliAttribution from "../components/FineliAttribution.vue";
const { t, locale } = useI18n(); const { number, date: formatDate, productName } = useFormat(); const confirm = useConfirm();
const date = ref(today()); const entryDate = ref(today());
const entries = useResource<FoodEntry[]>(() => `foods?from=${date.value}&to=${date.value}`);
const selectedProduct = ref<Product | null>(null); const editing = ref<FoodEntry | null>(null); const quantity = ref<number | null>(100);
const busy = ref(false); const error = ref(""); const status = ref("");
const selected = computed(() => editing.value?.product || selectedProduct.value);
const preview = computed(() => selected.value && quantity.value && quantity.value > 0 && quantity.value <= 100000 ? foodNutrition(selected.value, quantity.value, selected.value.unit) : null);
function reset() { editing.value = null; selectedProduct.value = null; quantity.value = 100; entryDate.value = date.value; }
function edit(entry: FoodEntry) { editing.value = entry; quantity.value = entry.quantity; entryDate.value = entry.date; status.value = ""; document.getElementById("food-editor")?.scrollIntoView(); }
async function save() {
  if (!selected.value || !quantity.value) return;
  busy.value = true; error.value = ""; status.value = "";
  try {
    const body = { quantity: quantity.value, date: entryDate.value };
    await api(editing.value ? `foods/${editing.value.id}` : "foods", editing.value ? "PATCH" : "POST",
      editing.value ? body : { ...body, productId: selected.value.id, unit: selected.value.unit });
    const sameDate = date.value === entryDate.value; date.value = entryDate.value; reset();
    if (sameDate) await entries.reload(); status.value = "common.saved";
  } catch (failure) { error.value = errorKey(failure); } finally { busy.value = false; }
}
function remove(entry: FoodEntry) {
  confirm.require({ header: t("common.confirm"), message: t("common.confirmDelete"), acceptLabel: t("common.delete"), rejectLabel: t("common.cancel"), accept: async () => {
    busy.value = true; error.value = "";
    try { await api(`foods/${entry.id}`, "DELETE"); if (editing.value?.id === entry.id) reset(); await entries.reload(); status.value = "common.deleted"; }
    catch (failure) { error.value = errorKey(failure); } finally { busy.value = false; }
  } });
}
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t('nav.food') }}</h1></header><FineliAttribution />
    <Message v-if="error || entries.error.value" severity="error" :closable="false"><div class="row">{{ t(error || entries.error.value) }}<Button :label="t('common.retry')" severity="secondary" @click="entries.reload" /></div></Message>
    <p v-if="status" role="status">{{ t(status) }}</p>
    <div class="two-columns"><section id="food-editor" class="panel stack"><h2>{{ t(editing ? 'diary.editFood' : 'diary.addFood') }}</h2>
      <FineliSearch v-if="!editing" input-id="food-query" :selected-ids="selectedProduct ? [selectedProduct.id] : []" @select="selectedProduct = $event" @clear="selectedProduct = null" />
      <p v-if="selected">{{ productName(selected) }}</p>
      <form class="stack" @submit.prevent="save"><div class="form-grid"><label for="food-quantity">{{ t('diary.quantity', { unit: selected?.unit || 'g / ml' }) }}<InputNumber input-id="food-quantity" v-model="quantity" :min="0.01" :max="100000" :max-fraction-digits="2" :locale="locale" required /></label><label for="food-date">{{ t('diary.entryDate') }}<input id="food-date" v-model="entryDate" type="date" min="1900-01-01" max="2100-12-31" required /></label></div>
        <dl v-if="preview" class="facts"><div><dt>{{ t('diary.sugars') }}</dt><dd>{{ number(preview.sugar, 'g') }}</dd></div><div><dt>{{ t('diary.energy') }}</dt><dd>{{ number(preview.foodEnergy, 'kcal') }}</dd></div><div><dt>{{ t('diary.sugarEnergy') }}</dt><dd>{{ number(preview.sugarEnergy, 'kcal') }}</dd></div></dl>
        <p v-if="preview" class="hint">{{ t('diary.teaspoons', { value: number(preview.teaspoons) }) }}</p><p class="hint">{{ t('diary.unitNote') }}</p>
        <div class="row"><Button type="submit" :label="t(editing ? 'common.save' : 'diary.addFood')" :loading="busy" :disabled="!selected || !quantity" /><Button v-if="editing" :label="t('common.cancel')" severity="secondary" @click="reset" /></div>
      </form></section>
      <section class="panel stack"><div class="row between"><h2>{{ t('diary.entries') }}</h2><label for="food-view-date">{{ t('diary.viewDate') }}<input id="food-view-date" v-model="date" type="date" required /></label></div><p v-if="entries.loading.value" role="status">{{ t('common.loading') }}</p><p v-else-if="!entries.data.value?.length">{{ t('common.empty') }}</p>
        <article v-for="entry in (entries.data.value || [])" :key="entry.id" class="entry"><h3>{{ productName(entry.product) }}</h3><p>{{ number(entry.quantity, entry.product.unit) }} · {{ formatDate(entry.date) }}</p><p>{{ t('diary.sugars') }}: {{ number(foodNutrition(entry.product, entry.quantity, entry.product.unit).sugar, 'g') }} · {{ t('diary.energy') }}: {{ number(foodNutrition(entry.product, entry.quantity, entry.product.unit).foodEnergy, 'kcal') }}</p><small>{{ entry.product.source }} · {{ t('diary.snapshot') }}</small><small v-if="entry.product.fetchedAt">{{ t('catalog.updated', { date: formatDate(entry.product.fetchedAt, true) }) }}</small><div class="row"><Button :label="t('common.edit')" severity="secondary" size="small" :disabled="busy" @click="edit(entry)" /><Button :label="t('common.delete')" severity="danger" outlined size="small" :disabled="busy" @click="remove(entry)" /></div></article>
      </section></div></div>
</template>
