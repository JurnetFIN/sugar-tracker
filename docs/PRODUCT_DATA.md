# Product information boundary

## Request method and diagnostics

The upstream endpoint requires **POST**, as clarified by the user and demonstrated by a browser POST returning 200. The adapter previously relied on fetch's default GET, which is a request-contract bug. It now sends POST with the supplied path/query parameters in the URL and no body. The browser-facing `/api/catalog/products` route remains GET. The earlier HTTP 403 was observed with the wrong upstream method and is not proof that the corrected POST is denied.

After the correction, the user retested the local proxy and confirmed that the backend POST still receives HTTP 403. The browser's POST/200 and backend's POST/403 therefore remain different outcomes. Cloudflare challenge cookies visible in the user's browser suggest a browser-session or anti-bot restriction, but the exact refusing rule has not been determined. No cookie values were stored or reused. A supported server-to-server endpoint/access arrangement remains necessary for reliable live deployment.

If the corrected request fails, safe diagnostics distinguish HTTP status, DNS/TLS/network, redirects and response format. A 403 returns `UPSTREAM_FORBIDDEN` with `reason: HTTP_STATUS` and `upstreamStatus: 403`. The service cancels rejected response bodies and never replaces failed searches with examples. See [DEPLOYMENT.md](DEPLOYMENT.md) and `npm run diagnose:kruoka`.

The public product search uses POST https://www.k-ruoka.fi/kr-api/v2/product-search/{encoded-query} through the existing Next.js server. The browser calls /api/catalog/products using GET. The base URL and defaults live in backend/integrations/kruoka/config.ts; the initial store is KRUOKA_STORE_ID or N106. Store identifiers are never fixed in individual UI components.

The API is undocumented. The referenced attachment was not present in this conversation; the user authorized using their field table and a live response instead. A live JSON response could not be obtained: Node fetch failed DNS lookup; navigating the example URL in the browser landed on K-Ruoka's homepage. This does not establish CORS support or prove the JSON contract. Server-side integration avoids depending on browser CORS in the application, but does not guarantee upstream availability or permission.

## Normalization

Raw fields remain optional/unknown until checked. The mapper reads result[].product and produces a compact CatalogProduct containing localized names, string EAN, image, brand/category/origin/measurements, regular pricing, a separate conditional offer, independent stock channels and store ID. UI code uses only that internal model. Unrecognized complex fields remain unknown rather than guessed.

Only finite, nonnegative JSON numbers are accepted as price numbers. Missing prices are null, not zero. Numeric EANs are not padded or reconstructed. Only HTTPS image URLs are accepted. No missing nutrition or product facts are estimated.

Discount types containing Plussa are labelled Plussa; other codes remain conditional until verified. They are not silently used as the public comparison price. Expired/future offers are excluded from active offers, with date-only end dates inclusive in Europe/Helsinki. No discount percentages are calculated.

The meaning and inclusion of componentPrice (including possible deposits) is unverified. Simple source values are displayed separately. They are never added to normal or offer prices. Unit prices without known units are shown as such and excluded from numeric unit comparisons. Online and in-store stock are separate, explicit optional booleans; generic availability text is not stock.

Search is debounced by 400 ms, cancellable, paged and bounded. Timeout is 10 s. Successful responses are cached for 60 s in a 100-key process-local cache. Unknown envelopes, unusable rows, malformed JSON, HTML responses, network errors and rate limits remain errors; no demonstration catalogue replaces them. Pagination conservatively uses page length when no verified total is available, so an exactly full final page may be followed by an empty page.

Filtering and sorting apply to the loaded page. Whole-catalogue price ranking is not claimed. Adding another chain requires an adapter to CatalogProduct and its own configuration, not a rewrite of product presentation.

## Existing diary examples

The earlier fictional nutrition catalogue remains solely for existing diary functionality and is isolated under backend/fixtures/diary-products.ts. It is explicitly labelled and is not live K-Ruoka nutrition. The former unavailable K-Ruoka placeholder and silent fictional fallback were removed. The old PRODUCT_PROVIDER environment switch is no longer used.

Tests/fixtures/kruoka.ts is explicitly synthetic contract test data. It is never imported by production product search. Before accepting a live rollout, capture an actual response in an authorized working environment and verify the mapper, pricing units, offer conditions, deposits, images and stock channels. See [P0/P1/P2 findings](PRODUCT_SEARCH_IMPLEMENTATION.fi.md).
