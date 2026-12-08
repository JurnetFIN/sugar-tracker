import { describe, expect, it } from "vitest";
import { mapSKaupatProduct } from "../../backend/integrations/skaupat/mapper";
import { activeOffer, comparablePrice, localizedName } from "../../backend/models/catalog";
import { productRow } from "../fixtures/skaupat";
const store = "513971200";
const mapped = () => mapSKaupatProduct(productRow().product, store)!;
const campaignProduct = () => mapSKaupatProduct(productRow({ pricing: { regularPrice: 4.99, currentPrice: 3.99,
  campaignPrice: 3.99, comparisonPrice: 1.06, comparisonUnit: "LTR", campaignPriceValidUntil: "2099-12-31" } }).product, store)!;

describe("S-kaupat product mapping", () => {
  it("maps the supplied product without adding the deposit again or inventing package size", () => {
    const p = mapped(); expect(p.source).toBe("skaupat"); expect(p.normal.amount).toBe(4.99);
    expect(p.deposit).toBe(0.8); expect(p.normal.unitPrice).toBe(1.4); expect(p.normal.unit).toBe("l");
    expect(p.measurements).toBeNull(); expect(p.offer).toBeNull(); expect(p.storeId).toBe(store);
    expect(p.category.fi).toBe("Cola-juomat"); expect(p.origin.fi).toBeNull();
    expect(p.availability).toMatchObject({ online: null, store: null });
  });
  it("preserves leading zeroes in EANs and never translates names locally", () => {
    const p = mapSKaupatProduct(productRow({ id: "0000064028231", ean: "0000064028231" }).product, store)!;
    expect(p.ean).toBe("0000064028231"); expect(localizedName(p.name, "en")).toBe(productRow().product.name);
    const english = mapSKaupatProduct({ id: "p", name: "Returned English name" }, store, "en")!;
    expect(english.name).toEqual({ fi: null, en: "Returned English name" });
  });
  it("leaves missing data unknown, including numeric EANs and generic availability", () => {
    const p = mapSKaupatProduct({ id: "p", name: "Nimi", ean: 123, availability: "available" }, store)!;
    expect(p.ean).toBeNull(); expect(p.normal.amount).toBeNull(); expect(p.image).toBeNull();
    expect(p.deposit).toBeNull(); expect(p.availability.store).toBeNull(); expect(p.availability.online).toBeNull();
  });
  it("does not treat numeric strings, negative or invalid numbers as prices", () => {
    for (const value of ["", "2.5", -1, NaN, Infinity, null]) {
      expect(mapSKaupatProduct({ id: "p", pricing: { regularPrice: value } }, store)!.normal.amount).toBeNull();
    }
    expect(mapSKaupatProduct({ id: "p", pricing: { regularPrice: 0, currentPrice: 0 } }, store)!.normal.amount).toBe(0);
  });
  it("keeps campaign conditions unknown and its unit price separate from the regular price", () => {
    const p = campaignProduct(); expect(p.offer?.membership).toBe("unknown"); expect(p.offer?.amount).toBe(3.99);
    expect(p.offer?.unitPrice).toBe(1.06); expect(p.normal.unitPrice).toBeNull();
    expect(comparablePrice(p).amount).toBe(4.99); expect(p.offer?.percentage).toBeNull();
  });
  it("excludes expired and future offers and uses the full Finnish end date", () => {
    const p = campaignProduct(); p.offer!.endDate = "2026-11-29";
    expect(activeOffer(p, Date.parse("2026-11-29T21:59:59Z"))).not.toBeNull();
    expect(activeOffer(p, Date.parse("2026-11-29T22:00:00Z"))).toBeNull();
    p.offer!.endDate = "2099-12-31"; p.offer!.startDate = "2027-01-01";
    expect(activeOffer(p, Date.parse("2026-11-29T12:00:00Z"))).toBeNull();
  });
  it("resolves the image template and rejects unsafe or unrelated image hosts", () => {
    expect(mapped().image).toBe("https://cdn.s-cloud.fi/v1/w_256,q_80/assets/dam-id/7bQ5w3Ma4fVAtQuNrguBjD.jpg");
    for (const urlTemplate of ["javascript:alert(1)", "https://other.invalid/image.jpg"]) {
      expect(mapSKaupatProduct({ id: "p", productDetails: { productImages: { mainImage: { urlTemplate } } } }, store)!.image).toBeNull();
    }
  });
  it("rejects unidentified products, different stores and global fallback data", () => {
    expect(mapSKaupatProduct({}, store)).toBeNull();
    expect(mapSKaupatProduct(productRow({ storeId: "other" }).product, store)).toBeNull();
    expect(mapSKaupatProduct(productRow({ isGlobalFallback: true }).product, store)).toBeNull();
  });
  it("prefers store-edge pricing and normalizes equivalent units without calculating prices", () => {
    const p = mapSKaupatProduct(productRow({ store: { pricing: { regularPrice: 2, currentPrice: 2,
      comparisonPrice: 40, comparisonUnit: "KG", isApproximatePrice: true } } }).product, store)!;
    expect(p.normal).toEqual({ amount: 2, unitPrice: 40, unit: "kg" }); expect(p.approximatePrice).toBe(true);
    expect(mapSKaupatProduct(productRow({ pricing: { comparisonUnit: "KGM" } }).product, store)!.normal.unit).toBe("kg");
  });
});
