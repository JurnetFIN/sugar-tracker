# Product data contract: S-kaupat

The catalog now uses S-ryhmä's S-kaupat API instead of K-Ruoka. The user supplied a successful `kola` request and its real JSON response on 2026-12-08. This is the source for field mapping, not a third-party schema or guessed GraphQL document. Their subsequent local Node diagnostic confirmed 22 mapped products when the supplied public header context was included. Independent live access from the agent's execution environment still fails DNS resolution (`ENOTFOUND`); availability from every deployment is not certified.

## Request boundary

The browser calls the existing validated `GET /api/catalog/products?q=kola&storeId=513971200&language=fi&offset=0&limit=24`. The server sends GET to `https://api.s-kaupat.fi/` with `operationName=RemoteFilteredProducts`, JSON-encoded `variables` and `extensions.persistedQuery`.

Variables preserve the supplied facets, `loop54DirectSearch: true` and `useRandomId: true`; dynamic query/store/page values are encoded using URLSearchParams. Local `offset` maps to upstream `from`. The supplied public SHA-256 query hash is centralized in `backend/integrations/skaupat/config.ts`. `SKAUPAT_STORE_ID` defaults to `513971200`; `SKAUPAT_QUERY_HASH` can override the pinned operation. Neither is an authentication credential. `KRUOKA_STORE_ID` is obsolete.

The request sends Accept, Content-Type, Accept-Language and the verified public context from the supplied successful request: `Origin: https://www.s-kaupat.fi`, `x-client-name: skaupat-web`, and the observed `x-client-version`. These values are centralized in config; `SKAUPAT_CLIENT_VERSION` optionally overrides the observed version. Cookies, authorization tokens and browser transport headers are not forwarded.

The controlled local comparison returned CloudFront HTTP 403 with only the original application headers, including when using the supplied URL. Both variants containing the supplied Origin/client headers returned 22 products and total 22. This establishes that the complete tested header set works locally; which individual header is required has not been isolated. The production adapter uses that same tested set. Apollo client-library metadata remains omitted because the application's existing URL succeeded with just the header change. The observed CORS header permits the S-kaupat website origin, so the browser continues using the same-origin server proxy.

The existing 400 ms debounce, cancellation, ten-second timeout, 60-second process-local cache and 100-key bound remain. Cache keys include locale, store, query and pagination. Successful pages are cloned to prevent caller mutation. Errors are not cached. No external cache or new dependency was added.

## Normalization

| Application fact | S-kaupat source / interpretation |
| --- | --- |
| Products | `data.store.products.productListItems[].product` |
| Pagination | `total`, `from`, `limit`; `hasMore` uses raw row count and total before conservative exclusions |
| Identity | `id`, string-only `ean` preserving leading zeroes |
| Name | `name` returned for the requested Accept-Language; no local machine translation |
| Brand | `brandName` |
| Category | First `hierarchyPath[].name`, most specific first in the supplied response |
| Regular price | `store.pricing.regularPrice`, otherwise `pricing.regularPrice` |
| Campaign price | `campaignPrice`, separate from the regular price |
| Unit price | `comparisonPrice` only associated with a price equal to `currentPrice` |
| Comparison unit | `comparisonUnit`; LTR/L → l, KG/KGM → kg, GRM/G → g, MLT/ML → ml, PCE/KPL → pcs |
| Deposit | `pricing.depositPrice`, falling back to product `depositPrice`; displayed separately, never added or subtracted |
| Campaign validity | `campaignPriceValidUntil`, validated; no invented start date |
| Approximate price | `isApproximatePrice` / `approxPrice` |
| Image | `productDetails.productImages.mainImage.urlTemplate`, then hero/variable images; resolve MODIFIERS to `w_256,q_80` and EXTENSION to `jpg` on HTTPS cdn.s-cloud.fi only |
| Package size | Only explicit numeric `consumerPackageSize` plus a recognized `consumerPackageUnit`; not parsed from product names |
| Availability | Unknown: the sample's `availability` is null, with no established channel semantics |
| Country of origin | Unknown: not supplied by this operation |

Store-edge pricing takes precedence as a complete pricing object; missing regular prices remain unknown. No arithmetic derives a regular unit price from a campaign unit price. Unknown comparison units are not compared. The first captured product remains EUR 4.99 with a reported EUR 0.80 deposit and EUR 1.40/l unit price. These values are not recomputed: the sample is consistent with the total containing the deposit and the comparison price excluding it, but a universal pricing rule has not been independently certified.

The supplied response has no campaign examples or non-null `primaryDiscountRule`. Campaign eligibility/membership is therefore unknown. Campaigns are displayed separately as conditional; comparison sorting uses regular prices until public eligibility is established. No S-Etukortti or universal-offer condition is inferred from a missing rule. No discount percentage is calculated. Missing prices never become zero.

The response store must match the requested store. Products from a different store or marked `isGlobalFallback: true` are excluded; their prices are not presented as this store's prices. The overall upstream total may include excluded products, so the UI distinguishes page product count from total matches. Unknown fields do not become availability claims, translations or origin information. English requests use `Accept-Language: en`; actual upstream English coverage still needs live verification.

## Errors and provider changes

HTTP errors, redirects, HTML, invalid JSON, wrong envelopes, pagination mismatches and invalid identifiers have explicit sanitized diagnostics. A 403 additionally reports only finite response-type/edge/denial classifications from headers and a bounded first response chunk; raw response text and arbitrary headers are never returned or logged. A CloudFront error classification identifies the response signature, not a particular WAF rule. GraphQL `errors` are checked even on HTTP 200; partial data with errors is rejected. `PERSISTED_QUERY_NOT_FOUND` becomes localized `QUERY_UNAVAILABLE`. No automatic scraping or guessed-query retry is performed. This undocumented operation can change or be evicted; updating the persisted query or public client version is a known maintenance requirement.

## Test data and existing diary

`tests/fixtures/skaupat.ts` contains representative real product fields from the supplied response. Its overrides and small pagination wrappers are explicitly test-only cases. They are never imported by the production adapter. Runtime search always requests the real provider; there is no fictional fallback.

The existing fictional nutrition catalogue remains separate under `backend/fixtures/diary-products.ts`, labelled in the UI. S-kaupat prices are not nutrition information and do not replace saved diary snapshots. No database migration or diary record change is required.
