/** Optional fields from the user-supplied response; the mapper validates runtime values. */
export interface SKaupatPricing {
  regularPrice?: unknown; currentPrice?: unknown; campaignPrice?: unknown;
  comparisonPrice?: unknown; comparisonUnit?: unknown; depositPrice?: unknown;
  campaignPriceValidUntil?: unknown; primaryDiscountRule?: unknown; isApproximatePrice?: unknown;
}
export interface SKaupatProduct {
  id?: unknown; ean?: unknown; name?: unknown; brandName?: unknown; storeId?: unknown;
  pricing?: SKaupatPricing; store?: { pricing?: SKaupatPricing };
  price?: unknown; comparisonPrice?: unknown; comparisonUnit?: unknown; depositPrice?: unknown;
  approxPrice?: unknown; availability?: unknown; isGlobalFallback?: unknown;
  consumerPackageSize?: unknown; consumerPackageUnit?: unknown;
  hierarchyPath?: unknown; productDetails?: { productImages?: unknown };
}
export interface SKaupatResponse {
  data?: { store?: { id?: unknown; products?: {
    total?: unknown; from?: unknown; limit?: unknown;
    productListItems?: Array<{ product?: SKaupatProduct }>;
  } } | null };
  errors?: Array<{ message?: unknown; extensions?: { code?: unknown } }>;
}
