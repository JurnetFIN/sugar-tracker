export type CatalogLanguage = "fi" | "en";
export type LocalizedText = { fi: string | null; en: string | null };
export interface CatalogPrice {
  amount: number | null;
  unitPrice: number | null;
  unit: string | null;
}
export interface CatalogOffer extends CatalogPrice {
  percentage: number | null;
  type: string | null;
  membership: "general" | "unknown";
  endDate: string | null;
  startDate: string | null;
}
export interface CatalogProduct {
  source: "skaupat";
  id: string;
  ean: string | null;
  name: LocalizedText;
  image: string | null;
  brand: string | null;
  category: LocalizedText;
  origin: LocalizedText;
  measurements: string | null;
  normal: CatalogPrice;
  offer: CatalogOffer | null;
  deposit: number | null;
  approximatePrice: boolean;
  // Preserve components without asserting that they are deposits or adding them to prices.
  priceComponent: string | null;
  availability: { online: boolean | null; store: boolean | null; description: string | null };
  storeId: string;
}
export interface CatalogPage {
  products: CatalogProduct[];
  offset: number;
  limit: number;
  hasMore: boolean;
  total?: number;
  storeId: string;
  fetchedAt: string;
}
export function localizedName(value: LocalizedText, language: CatalogLanguage): string | null {
  return value[language] || value.fi || value.en;
}
export function activeOffer(product: CatalogProduct, now = Date.now()): CatalogOffer | null {
  const offer = product.offer;
  if (!offer) return null;
  // Date-only validity refers to the store's Finnish calendar, including the end date.
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Helsinki" }).format(now);
  if (offer.endDate && (offer.endDate.length === 10 ? offer.endDate < day : Date.parse(offer.endDate) < now)) return null;
  if (offer.startDate && (offer.startDate.length === 10 ? offer.startDate > day : Date.parse(offer.startDate) > now)) return null;
  return offer;
}
export function comparablePrice(product: CatalogProduct, now = Date.now()): CatalogPrice {
  const offer = activeOffer(product, now);
  // Unverified offer conditions and membership prices never silently become the public price.
  return offer?.membership === "general" && offer.amount !== null ? offer : product.normal;
}
