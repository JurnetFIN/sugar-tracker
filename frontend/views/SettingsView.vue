<script setup lang="ts">
import { ref, watch } from "vue"; import { useI18n } from "vue-i18n";
import Button from "primevue/button"; import InputNumber from "primevue/inputnumber"; import InputText from "primevue/inputtext"; import Message from "primevue/message"; import { useConfirm } from "primevue/useconfirm";
import type { Preferences } from "../../backend/models/types"; import { useResource } from "../composables/useResource"; import { api, errorKey } from "../lib/http"; import { authAction } from "../lib/auth";
const { t, locale } = useI18n(); const confirm = useConfirm(); const preferences = useResource<Preferences>("preferences");
const weight = ref<number | null>(null); const confirmation = ref(""); const busy = ref(false); const error = ref(""); const status = ref(""); const touched = ref(false);
watch(preferences.data, value => { if (!touched.value) weight.value = value?.weightKg ?? null; });
async function save() {
  busy.value = true; error.value = ""; status.value = "";
  try { await api("preferences", "PATCH", { weightKg: weight.value }); status.value = "common.saved"; }
  catch (failure) { error.value = errorKey(failure); } finally { busy.value = false; }
}
function remove() {
  if (confirmation.value !== "DELETE") return;
  confirm.require({ header: t("common.confirm"), message: t("settings.confirmDelete"), acceptLabel: t("common.delete"), rejectLabel: t("common.cancel"), accept: async () => {
    busy.value = true; error.value = "";
    try { await api("account", "DELETE", { confirmation: confirmation.value }); await authAction("signout"); }
    catch (failure) { error.value = errorKey(failure); busy.value = false; }
  } });
}
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t('settings.title') }}</h1></header><Message v-if="error || preferences.error.value" severity="error" :closable="false"><div class="row">{{ t(error || preferences.error.value) }}<Button :label="t('common.retry')" @click="preferences.reload" /></div></Message><p v-if="status" role="status">{{ t(status) }}</p><p v-if="preferences.loading.value" role="status">{{ t('common.loading') }}</p>
    <form v-else-if="preferences.data.value" class="panel stack" @submit.prevent="save"><label for="settings-weight">{{ t('settings.weight') }}<InputNumber input-id="settings-weight" v-model="weight" :min="10" :max="500" :max-fraction-digits="2" :locale="locale" @update:model-value="touched = true" /></label><p class="hint">{{ t('settings.weightNote') }}</p><div><Button type="submit" :label="t('settings.save')" :loading="busy" /></div></form>
    <section class="panel stack"><h2>{{ t('settings.deleteTitle') }}</h2><p>{{ t('settings.deleteNote') }}</p><p>{{ t('settings.typeDelete') }}</p><form class="stack" @submit.prevent="remove"><label for="delete-confirmation">{{ t('settings.confirmation') }}<InputText id="delete-confirmation" v-model="confirmation" autocomplete="off" required pattern="DELETE" /></label><div><Button type="submit" :label="t('settings.deleteTitle')" severity="danger" :disabled="busy || confirmation !== 'DELETE'" /></div></form></section>
  </div>
</template>
