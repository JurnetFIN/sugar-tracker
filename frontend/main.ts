import { createApp } from "vue";
import PrimeVue from "primevue/config"; import ConfirmationService from "primevue/confirmationservice";
import App from "./App.vue"; import { i18n } from "./i18n"; import { preset } from "../themes/preset";
import type { AppConfig } from "./lib/config";
export function mount(element: HTMLElement, config: AppConfig): () => void {
  const app = createApp(App, { ...config }).use(i18n).use(PrimeVue, {
    theme: { preset, options: { darkModeSelector: false } }, ripple: false,
  }).use(ConfirmationService);
  app.mount(element);
  return () => app.unmount();
}
