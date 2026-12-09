import { useI18n } from "vue-i18n";
export function useFormat() {
  const { n, d, t, locale, te } = useI18n();
  const number = (value: number | null | undefined, unit = "") => value == null ? t("common.unknown") : `${n(value, "decimal")}${unit ? ` ${unit}` : ""}`;
  const money = (value: number | null | undefined) => value == null ? t("common.unknown") : n(value, "currency");
  const date = (value: string | null | undefined, timestamp = false) => value ? d(new Date(value.length === 10 ? `${value}T12:00:00` : value), timestamp ? "timestamp" : "date") : t("common.unknown");
  const productName = (product: { id?: string; name: string; names?: { fi: string | null; en: string | null } }) =>
    product.names?.[locale.value as "fi" | "en"] || product.names?.fi || product.names?.en
      || (product.id && te(`examples.${product.id}`) ? t(`examples.${product.id}`) : product.name);
  return { number, money, date, productName, locale };
}
