<script setup lang="ts">
import { ref } from "vue"; import { useI18n } from "vue-i18n"; import InputText from "primevue/inputtext"; import Button from "primevue/button"; import Message from "primevue/message";
const { t } = useI18n(); const secret = ref(""); const error = ref(false); const busy = ref(false);
async function login() { busy.value = true; error.value = false; try { const response = await fetch("/api/test-session", { method: "POST", headers: { "x-test-secret": secret.value } }); if (!response.ok) throw new Error(); location.assign("/dashboard"); } catch { error.value = true; busy.value = false; } }
</script>
<template><form class="panel stack prose" @submit.prevent="login"><h1>{{ t('auth.test') }}</h1><label for="test-secret">{{ t('auth.secret') }}<InputText id="test-secret" v-model="secret" type="password" required :minlength="32" autocomplete="off" /></label><Message v-if="error" severity="error" :closable="false">{{ t('auth.failed') }}</Message><Button type="submit" :label="t('auth.open')" :loading="busy" /></form></template>
