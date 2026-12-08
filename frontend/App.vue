<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n"; import { usePrimeVue } from "primevue/config";
import Button from "primevue/button"; import Select from "primevue/select"; import Message from "primevue/message"; import Drawer from "primevue/drawer"; import ConfirmDialog from "primevue/confirmdialog";
import { setLanguage } from "./i18n"; import { primeLocales } from "./locales/prime";
import { authAction, loadSession, type Session } from "./lib/auth";
import ProductsView from "./views/ProductsView.vue";
import type { AppConfig } from "./lib/config";
const FoodView = defineAsyncComponent(() => import("./views/FoodView.vue"));
const ActivityView = defineAsyncComponent(() => import("./views/ActivityView.vue"));
const StatisticsView = defineAsyncComponent(() => import("./views/StatisticsView.vue"));
const SettingsView = defineAsyncComponent(() => import("./views/SettingsView.vue"));
const LabelsView = defineAsyncComponent(() => import("./views/LabelsView.vue"));
const PrivacyView = defineAsyncComponent(() => import("./views/PrivacyView.vue"));
const DevLoginView = defineAsyncComponent(() => import("./views/DevLoginView.vue"));
const props = defineProps<AppConfig>();
const { t, locale } = useI18n(); const prime = usePrimeVue();
const path = location.pathname; const session = ref<Session | null>(null); const sessionLoading = ref(true);
const authError = ref(new URLSearchParams(location.search).has("error")); const drawer = ref(false);
const languages = computed(() => [{ label: t("app.finnish"), value: "fi" }, { label: t("app.english"), value: "en" }]);
const links = computed(() => [ { href: "/", key: "products" }, { href: "/compare", key: "compare" }, ...["dashboard", "food", "activity", "statistics", "settings"].map(key => ({ href: `/${key}`, key })) ]);
const personal = ["/compare", "/dashboard", "/food", "/activity", "/statistics", "/settings"].includes(path);
const active = (href: string) => path === href || href === "/" && path === "/products";
watch(locale, language => {
  setLanguage(language as "fi" | "en");
  if (prime.config.locale) Object.assign(prime.config.locale, primeLocales[language as "fi" | "en"]);
  document.title = `${t('app.name')} · ${t('app.purpose')}`;
}, { immediate: true });
onMounted(async () => { try { session.value = await loadSession(); } catch { authError.value = true; } finally { sessionLoading.value = false; } });
async function authenticate(action: "signin/google" | "signout") { try { await authAction(action, action === "signout" ? "/" : personal ? path : "/dashboard"); } catch { authError.value = true; } }
</script>
<template>
  <a class="skip" href="#main">{{ t('app.skip') }}</a>
  <header class="site-header"><div class="header-inner"><a class="brand" href="/">{{ t('app.name') }}</a><span class="header-purpose">{{ t('app.purpose') }}</span><label class="language" for="language"><span>{{ t('app.language') }}</span><Select input-id="language" v-model="locale" :options="languages" option-label="label" option-value="value" :aria-label="t('app.language')" /></label><Button v-if="session" :label="t('auth.logout')" severity="secondary" size="small" @click="authenticate('signout')" /><Button v-else-if="!sessionLoading && props.oauthConfigured" :label="t('auth.login')" size="small" :disabled="!props.oauthConfigured" @click="authenticate('signin/google')" /><Button class="mobile-menu" :label="t('app.menu')" severity="secondary" size="small" @click="drawer = true" /></div>
    <nav class="nav desktop-nav" :aria-label="t('app.menu')"><a v-for="link in links" :key="link.href" :href="link.href" :aria-current="active(link.href) ? 'page' : undefined">{{ t(`nav.${link.key}`) }}</a></nav>
  </header>
  <Drawer v-model:visible="drawer" :header="t('app.menu')"><nav class="nav drawer-nav" :aria-label="t('app.menu')"><a v-for="link in links" :key="link.href" :href="link.href" :aria-current="active(link.href) ? 'page' : undefined">{{ t(`nav.${link.key}`) }}</a><a href="/privacy">{{ t('app.privacy') }}</a></nav></Drawer>
  <main id="main" class="main stack"><Message v-if="authError" severity="error" :closable="false">{{ t('auth.failed') }}</Message>
    <ProductsView v-if="path === '/' || path === '/products'" :default-store-id="props.defaultStoreId" />
    <PrivacyView v-else-if="path === '/privacy'" />
    <DevLoginView v-else-if="path === '/dev-login' && props.testAuth" />
    <p v-else-if="sessionLoading" role="status">{{ t('common.loading') }}</p>
    <section v-else-if="personal && !session" class="panel stack"><h1>{{ t('auth.required') }}</h1><p v-if="!props.oauthConfigured">{{ t('auth.unconfigured') }}</p><div class="row"><Button :label="t('auth.login')" :disabled="!props.oauthConfigured" @click="authenticate('signin/google')" /><a v-if="props.testAuth" href="/dev-login">{{ t('auth.test') }}</a></div></section>
    <FoodView v-else-if="path === '/food'" /><ActivityView v-else-if="path === '/activity'" /><StatisticsView v-else-if="path === '/dashboard' || path === '/statistics'" :overview="path === '/dashboard'" /><SettingsView v-else-if="path === '/settings'" /><LabelsView v-else-if="path === '/compare'" />
    <Message v-else severity="error" :closable="false">{{ t('errors.NOT_FOUND') }}</Message>
  </main>
  <footer class="footer"><a href="/privacy">{{ t('app.privacy') }}</a></footer><ConfirmDialog />
</template>
