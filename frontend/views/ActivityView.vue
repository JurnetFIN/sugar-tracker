<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button"; import InputNumber from "primevue/inputnumber"; import Select from "primevue/select"; import Message from "primevue/message";
import { useConfirm } from "primevue/useconfirm";
import { activityTypes } from "../../backend/integrations/activities";
import { activityEnergy } from "../../backend/calculations";
import type { ActivityEntry, Preferences } from "../../backend/models/types";
import { useResource } from "../composables/useResource"; import { useFormat } from "../composables/useFormat";
import { api, errorKey, today } from "../lib/http";
const { t, locale } = useI18n(); const { number, date: formatDate } = useFormat(); const confirm = useConfirm();
const date = ref(today()); const entryDate = ref(today()); const code = ref(activityTypes[0].code);
const minutes = ref<number | null>(30); const weight = ref<number | null>(null); const intensity = ref<string | null>(null);
const editing = ref<ActivityEntry | null>(null); const busy = ref(false); const error = ref(""); const status = ref(""); const weightTouched = ref(false);
const entries = useResource<ActivityEntry[]>(() => `activities?from=${date.value}&to=${date.value}`); const preferences = useResource<Preferences>("preferences");
watch(preferences.data, value => { if (!editing.value && !weightTouched.value) weight.value = value?.weightKg ?? null; });
const types = computed(() => activityTypes.map(a => ({ label: t(`activities.${a.code}`), value: a.code })));
const intensities = computed(() => [{ label: t("diary.none"), value: null }, ...["light", "moderate", "vigorous"].map(value => ({ label: t(`diary.${value}`), value }))]);
const selected = computed(() => activityTypes.find(a => a.code === code.value)!);
const met = computed(() => editing.value?.activityCode === code.value ? editing.value.met : selected.value.met);
const estimate = computed(() => minutes.value && minutes.value > 0 && minutes.value <= 1440 ? activityEnergy(met.value, weight.value, minutes.value) : null);
function reset() { editing.value = null; minutes.value = 30; weightTouched.value = false; weight.value = preferences.data.value?.weightKg ?? null; intensity.value = null; entryDate.value = date.value; }
function edit(entry: ActivityEntry) { editing.value = entry; code.value = entry.activityCode; minutes.value = entry.minutes; weight.value = entry.weightKg; intensity.value = entry.intensity; entryDate.value = entry.date; document.getElementById("activity-editor")?.scrollIntoView(); }
async function save() {
  busy.value = true; error.value = ""; status.value = "";
  try {
    await api(editing.value ? `activities/${editing.value.id}` : "activities", editing.value ? "PATCH" : "POST", { activityCode: code.value, minutes: minutes.value, weightKg: weight.value, date: entryDate.value, intensity: intensity.value });
    const sameDate = date.value === entryDate.value; date.value = entryDate.value; reset();
    if (sameDate) await entries.reload(); status.value = "common.saved";
  } catch (failure) { error.value = errorKey(failure); } finally { busy.value = false; }
}
function remove(entry: ActivityEntry) {
  confirm.require({ header: t("common.confirm"), message: t("common.confirmDelete"), acceptLabel: t("common.delete"), rejectLabel: t("common.cancel"), accept: async () => {
    busy.value = true; error.value = "";
    try { await api(`activities/${entry.id}`, "DELETE"); if (editing.value?.id === entry.id) reset(); await entries.reload(); status.value = "common.deleted"; }
    catch (failure) { error.value = errorKey(failure); } finally { busy.value = false; }
  } });
}
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t('nav.activity') }}</h1></header><Message severity="info" :closable="false">{{ t('diary.activityNote') }}</Message>
    <Message v-if="error || entries.error.value || preferences.error.value" severity="error" :closable="false"><div class="row">{{ t(error || entries.error.value || preferences.error.value) }}<Button :label="t('common.retry')" severity="secondary" @click="entries.reload(); preferences.reload()" /></div></Message><p v-if="status" role="status">{{ t(status) }}</p>
    <div class="two-columns"><section id="activity-editor" class="panel stack"><h2>{{ t(editing ? 'diary.editActivity' : 'diary.addActivity') }}</h2><form class="stack" @submit.prevent="save">
      <label for="activity-type">{{ t('diary.activityType') }}<Select input-id="activity-type" :aria-label="t('diary.activityType')" v-model="code" :options="types" option-label="label" option-value="value" /></label>
      <div class="form-grid"><label for="activity-minutes">{{ t('diary.minutes') }}<InputNumber input-id="activity-minutes" v-model="minutes" :min="0.1" :max="1440" :max-fraction-digits="2" :locale="locale" required /></label><label for="activity-date">{{ t('diary.entryDate') }}<input id="activity-date" v-model="entryDate" type="date" min="1900-01-01" max="2100-12-31" required /></label><label for="activity-weight">{{ t('diary.weight') }}<InputNumber input-id="activity-weight" v-model="weight" :min="10" :max="500" :max-fraction-digits="2" :locale="locale" @update:model-value="weightTouched = true" /></label><label for="activity-intensity">{{ t('diary.intensity') }}<Select input-id="activity-intensity" :aria-label="t('diary.intensity')" v-model="intensity" :options="intensities" option-label="label" option-value="value" /></label></div>
      <p class="hint">{{ t('diary.intensityNote') }}</p><p>{{ number(met) }} MET · {{ t('diary.expenditure') }}: {{ number(estimate, 'kcal') }}</p><small v-if="weight === null">{{ t('diary.noWeight') }}</small><a :href="selected.source" target="_blank" rel="noreferrer">{{ t('diary.compendium') }}</a><small>{{ t('diary.compendiumNote') }}</small>
      <div class="row"><Button type="submit" :label="t(editing ? 'common.save' : 'diary.addActivity')" :loading="busy" :disabled="!minutes" /><Button v-if="editing" :label="t('common.cancel')" severity="secondary" @click="reset" /></div>
    </form></section>
    <section class="panel stack"><div class="row between"><h2>{{ t('diary.entries') }}</h2><label for="activity-view-date">{{ t('diary.viewDate') }}<input id="activity-view-date" v-model="date" type="date" required /></label></div><p v-if="entries.loading.value" role="status">{{ t('common.loading') }}</p><p v-else-if="!entries.data.value?.length">{{ t('common.empty') }}</p>
      <article v-for="entry in (entries.data.value || [])" :key="entry.id" class="entry"><h3>{{ t(`activities.${entry.activityCode}`) }}</h3><p>{{ number(entry.minutes, 'min') }} · {{ formatDate(entry.date) }}</p><p>{{ t('diary.expenditure') }}: {{ number(activityEnergy(entry.met, entry.weightKg, entry.minutes), 'kcal') }} · {{ number(entry.met) }} MET</p><small>{{ entry.weightKg === null ? t('diary.noWeight') : `${number(entry.weightKg, 'kg')} · ${t('diary.snapshot')}` }}{{ entry.intensity ? ` · ${t(`diary.${entry.intensity}`)}` : '' }}</small><div class="row"><Button :label="t('common.edit')" severity="secondary" size="small" :disabled="busy" @click="edit(entry)" /><Button :label="t('common.delete')" severity="danger" outlined size="small" :disabled="busy" @click="remove(entry)" /></div></article>
    </section></div></div>
</template>
