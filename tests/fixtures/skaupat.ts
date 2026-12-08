// Product fields captured from the user's S-kaupat kola response on 2026-12-08.
// Overrides and pagination wrappers are test cases, not application fallback data.
export const productRow = (overrides = {}) => ({ product: {
  id: "6415600501842", ean: "6415600501842", storeId: "513971200",
  name: "2-pack Coca-Cola Original Taste virvoitusjuoma muovipullo 1,5 L", brandName: "Coca-Cola",
  price: 4.99, comparisonPrice: 1.4, comparisonUnit: "LTR", depositPrice: 0.8,
  approxPrice: false, availability: null, isGlobalFallback: null,
  pricing: { regularPrice: 4.99, currentPrice: 4.99, campaignPrice: null, comparisonPrice: 1.4,
    comparisonUnit: "LTR", depositPrice: 0.8, isApproximatePrice: false, primaryDiscountRule: null,
    campaignPriceValidUntil: null },
  productDetails: { productImages: { mainImage: {
    urlTemplate: "https://cdn.s-cloud.fi/v1/{MODIFIERS}/assets/dam-id/7bQ5w3Ma4fVAtQuNrguBjD.{EXTENSION}",
  } } },
  hierarchyPath: [{ name: "Cola-juomat", slug: "alkoholi-ja-virvoitusjuomat/virvoitusjuomat/cola-juomat" }],
  consumerPackageSize: null, consumerPackageUnit: null, ...overrides,
} });
export const searchResponse = (rows = [productRow()], total = rows.length, from = 0, limit = 1) => ({
  data: { store: { id: "513971200", products: { total, from, limit, productListItems: rows } } },
});
