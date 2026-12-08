import { createI18n } from "vue-i18n";
import fi from "./locales/fi.json";
import en from "./locales/en.json";
export const languageKey = "sugartracker.language";
export function storedLanguage(): "fi" | "en" {
  try { return localStorage.getItem(languageKey) === "en" ? "en" : "fi"; } catch { return "fi"; }
}
export const i18n = createI18n({
  legacy: false, locale: storedLanguage(), fallbackLocale: "fi", messages: { fi, en },
  numberFormats: {
    fi: { currency: { style: "currency", currency: "EUR" }, decimal: { maximumFractionDigits: 2 } },
    en: { currency: { style: "currency", currency: "EUR" }, decimal: { maximumFractionDigits: 2 } },
  },
  datetimeFormats: {
    fi: { date: { year: "numeric", month: "numeric", day: "numeric" }, timestamp: { dateStyle: "short", timeStyle: "short" } },
    en: { date: { year: "numeric", month: "short", day: "numeric" }, timestamp: { dateStyle: "short", timeStyle: "short" } },
  },
});
export function setLanguage(language: "fi" | "en") {
  i18n.global.locale.value = language;
  document.documentElement.lang = language;
  try { localStorage.setItem(languageKey, language); } catch { /* Private mode may disallow persistence. */ }
}
