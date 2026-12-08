import type { CatalogLanguage, CatalogProduct, LocalizedText } from "../../models/catalog";
import type { SKaupatProduct } from "./types";

export const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const number = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
const units: Record<string, string> = { LTR: "l", L: "l", KGM: "kg", KG: "kg", GRM: "g", G: "g", MLT: "ml", ML: "ml", PCE: "pcs", KPL: "pcs" };
function unit(value: unknown): string | null { const code = text(value); return code ? units[code] || null : null; }
function date(value: unknown): string | null {
  const result = text(value);
  return result && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(result) && Number.isFinite(Date.parse(result)) ? result : null;
}
function imageUrl(value: unknown): string | null {
  const images = record(value);
  const candidates = [images.mainImage, images.mobileReadyHeroImage,
    ...(Array.isArray(images.variableImages) ? images.variableImages : [])];
  for (const candidate of candidates) {
    const template = text(record(candidate).urlTemplate);
    if (!template) continue;
    try {
      const url = new URL(template.replaceAll("{MODIFIERS}", "w_256,q_80").replaceAll("{EXTENSION}", "jpg"));
      if (url.protocol === "https:" && url.hostname === "cdn.s-cloud.fi" && !/[{}]/.test(decodeURI(url.href))) return url.href;
    } catch { /* Missing or unusable image. */ }
  }
  return null;
}
export function mapSKaupatProduct(input: unknown, requestedStoreId: string, language: CatalogLanguage = "fi"): CatalogProduct | null {
  const item = record(input) as SKaupatProduct;
  const id = text(item.id);
  if (!id) return null;
  const returnedStoreId = text(item.storeId);
  // Global fallback prices are not evidence of this store's price or assortment.
  if (item.isGlobalFallback === true || (returnedStoreId && returnedStoreId !== requestedStoreId)) return null;
  const storePricing = record(record(item.store).pricing);
  const pricing = Object.keys(storePricing).length ? storePricing : record(item.pricing);
  const regular = number(pricing.regularPrice);
  const current = number(pricing.currentPrice);
  const campaign = number(pricing.campaignPrice);
  const comparison = number(pricing.comparisonPrice);
  const comparisonUnit = unit(pricing.comparisonUnit);
  const deposit = number(pricing.depositPrice) ?? number(item.depositPrice);
  const hierarchy = Array.isArray(item.hierarchyPath) ? item.hierarchyPath : [];
  const localized = (value: unknown): LocalizedText => ({ fi: language === "fi" ? text(value) : null, en: language === "en" ? text(value) : null });
  const size = number(item.consumerPackageSize), sizeUnit = unit(item.consumerPackageUnit);
  return {
    source: "skaupat", id, ean: text(item.ean), name: localized(item.name),
    image: imageUrl(record(item.productDetails).productImages), brand: text(item.brandName),
    category: localized(record(hierarchy[0]).name), origin: { fi: null, en: null },
    measurements: size !== null && sizeUnit ? `${size} ${sizeUnit}` : null,
    // comparisonPrice belongs to currentPrice, not necessarily to regularPrice.
    normal: { amount: regular, unitPrice: regular !== null && regular === current ? comparison : null, unit: comparisonUnit },
    offer: campaign !== null ? {
      amount: campaign, unitPrice: campaign === current ? comparison : null, unit: comparisonUnit,
      percentage: null, type: null, membership: "unknown", startDate: null, endDate: date(pricing.campaignPriceValidUntil),
    } : null,
    deposit, approximatePrice: pricing.isApproximatePrice === true || item.approxPrice === true,
    priceComponent: null,
    // The sample's availability is null; no channel/stock contract has been established.
    availability: { online: null, store: null, description: null },
    storeId: returnedStoreId || requestedStoreId,
  };
}
