import { describe, expect, it } from "vitest";
import { mapKRuokaProduct } from "../../backend/integrations/kruoka/mapper";
import { activeOffer, comparablePrice, localizedName } from "../../backend/models/catalog";
import { productRow } from "../fixtures/kruoka";
const mapped = () => mapKRuokaProduct(productRow().product, "N106")!;
describe("Conservative product mapping", () => {
  it("preserves EAN leading zeroes, bilingual names and store-specific facts", () => {
    const p = mapped(); expect(p.ean).toBe("0012345678901"); expect(localizedName(p.name, "en")).toBe("Test cola");
    expect(p.normal.amount).toBe(2.5); expect(p.priceComponent).toBe("0.2"); expect(p.storeId).toBe("N106");
    expect(p.availability).toMatchObject({ online: false, store: true });
  });
  it("falls back to Finnish and leaves unprovided prices, stock and images unknown", () => {
    const p = mapKRuokaProduct({ id: "partial", localizedName: { finnish: "Nimi" }, ean: 123 }, "S1")!;
    expect(localizedName(p.name, "en")).toBe("Nimi"); expect(p.normal.amount).toBeNull(); expect(p.image).toBeNull();
    expect(p.ean).toBeNull(); expect(p.availability.store).toBeNull(); expect(p.storeId).toBe("S1");
  });
  it("does not treat empty strings, numeric strings, negative or invalid numbers as prices", () => {
    for (const value of ["", "2.5", -1, NaN, Infinity, null]) {
      expect(mapKRuokaProduct({ id: "p", mobilescan: { pricing: { normal: { price: value } } } }, "N106")!.normal.amount).toBeNull();
    }
    expect(mapKRuokaProduct({ id: "p", mobilescan: { pricing: { normal: { price: 0 } } } }, "N106")!.normal.amount).toBe(0);
  });
  it("keeps Plussa and unrecognized discounts separate from public comparison prices", () => {
    const p = mapped(); expect(p.offer?.membership).toBe("plussa"); expect(comparablePrice(p).amount).toBe(2.5);
    p.offer!.membership = "unknown"; expect(comparablePrice(p).amount).toBe(2.5);
  });
  it("excludes expired and future offers and uses the full Finnish end date", () => {
    const p = mapped(); p.offer!.endDate = "2026-11-29";
    expect(activeOffer(p, Date.parse("2026-11-29T21:59:59Z"))).not.toBeNull();
    expect(activeOffer(p, Date.parse("2026-11-29T22:00:00Z"))).toBeNull();
    p.offer!.endDate = "2099-12-31"; p.offer!.startDate = "2027-01-01";
    expect(activeOffer(p, Date.parse("2026-11-29T12:00:00Z"))).toBeNull();
  });
  it("never interprets a generic availability status as in-store stock", () => {
    const p = mapKRuokaProduct({ id: "p", availability: "available" }, "N106")!;
    expect(p.availability.store).toBeNull(); expect(p.availability.online).toBeNull();
  });
  it("rejects rows without identifiers and unsafe image protocols", () => {
    expect(mapKRuokaProduct({}, "N106")).toBeNull();
    expect(mapKRuokaProduct({ id: "p", images: [{ url: "javascript:alert(1)" }] }, "N106")!.image).toBeNull();
  });
});
