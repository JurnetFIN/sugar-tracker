# Actual verification results

## Latest follow-up: S-kaupat CloudFront 403 header fix

- The user ran the controlled local Node comparison. `application` and `supplied-url` received HTTP 403 / HTML / CloudFront error signatures. `supplied-headers` and `supplied-request` both returned **22 mapped products, total 22**. The production adapter now sends the exact public Origin/client header set from that successful comparison. No query-body or parser change was needed.
- Config centralizes Origin, client name and the observed client version. `SKAUPAT_CLIENT_VERSION` provides an optional override; current defaults require no environment change. The diagnostic's optional comparison now removes header groups from the corrected application request to help isolate future regressions.
- Added bounded, sanitized 403 response classification and a regression assertion for the successful header set. `npm test`: **107 tests / 8 files passed**. `npm run lint`: passed. `npm run typecheck`: passed, including all 11 SFCs.
- This follow-up changed the server adapter and CLI only. The agent's direct comparison run failed DNS (`ENOTFOUND`); the live positive evidence above is the user's supplied command output. No new browser run, full production build, Vercel deployment or production HTTP endpoint test is claimed for this header fix. Prior UI/build results and limitations follow below.

## Earlier follow-up: replacement with S-kaupat

- Replaced the K-Ruoka adapter with the exact S-kaupat persisted GraphQL operation supplied by the user. Mapping uses representative fields captured from their real `kola` response; overrides and pagination wrappers remain test-only.
- `npm test`: **106 tests in 8 files passed**. Covers request encoding, GET/language, store/locale/page cache separation, total-based pagination, GraphQL HTTP-200 errors, expired persisted operations, malformed/store-mismatched responses, timeout/cancellation, conservative prices/deposits, and unknown availability.
- `npm run lint`: passed. `npm run typecheck`: passed, including TypeScript and compilation/checking of all 11 SFCs. The earlier missing generated Next types no longer blocked this run. An SFC diagnostic for the new optional total was corrected before the successful run.
- `npm run build:ui`: passed. A complete `npm run build` was attempted in an isolated source copy so the existing development server's `.next` was not disturbed. Vue compilation passed; Next failed with Windows `EPERM` while creating `.next/types/app/privacy`. A successful full production build is **not** claimed for this provider replacement.
- Focused system-Chrome browser verification used the actual built Vue modules, product service and mapper, with provider HTTP responses intercepted from the captured fixture plus explicit test variations. It checked the default store, EUR 4.99 price / EUR 0.80 deposit / EUR 1.40 per litre without double counting, unknown stock, missing price/image, live language switch without navigation and persistence after reload, comparison, pagination, empty results, HTTP denial and persisted-query failure.
- Browser widths **360, 390, 768 and 1440 px** passed overflow checks. Desktop/mobile screenshots were inspected. No uncaught application errors or unexpected console errors remained; intentional image 404/provider 502 cases produced expected browser resource errors.
- This intercepted browser check does not establish real Next HTTP routing, live image CDN rendering, provider English coverage or S-kaupat server-to-server connectivity. `npm run diagnose:skaupat` was executed and failed with `UPSTREAM`, `NETWORK`, `ENOTFOUND` because DNS is restricted here. The user supplied a real successful response; an independent live success is **not** claimed.
- Updated deployment/environment instructions. No Vercel deployment, OAuth test or database migration was performed for this provider change.

## Historical follow-up: K-Ruoka POST and Vercel configuration

- Corrected K-Ruoka's upstream method to POST, preserving URL parameters and leaving the browser-facing API route as GET. A regression test checks the method and absence of an invented body.
- Added redacted HTTP/network/format diagnostics, explicit fi/en 403 handling, and cancellation of rejected response bodies. Added `npm run diagnose:kruoka`.
- `npm run lint`: passed. `npm test`: **99 tests in 8 files passed**. `npm run build:ui`: passed.
- Source TypeScript and the 11 compiled SFCs passed a source-only check with the same compiler options. The normal `npm run typecheck` encountered missing generated `.next/types` files (`TS6053`) in this environment; the source-only check excludes those generated files and is not claimed as a full Next generated-type check.
- The live diagnostic from the execution environment remains blocked by DNS (`ENOTFOUND`). The user confirmed that, after the POST correction, their backend request still receives upstream HTTP 403 while the browser's POST returns 200. **Live integration is not fixed or certified.**
- Added `vercel.json` selecting Next.js, `npm ci` and the complete `npm run build` pipeline. Updated deployment instructions. No Vercel deployment or production HTTP/OAuth test was performed during this follow-up.

The results below describe the earlier UI-migration verification, rather than a new full production build in this follow-up.

## Automated project checks

| Command | Result |
| --- | --- |
| `npm run lint` | Passed. Includes Vue SFC parsing; React hook rules are scoped away from Vue setup. |
| `npm run typecheck` | Passed. TypeScript plus compilation/checking of 11 Vue SFCs. This is narrower than full vue-tsc template prop inference. |
| `npm test` | Passed: 94 tests in 8 files. Includes PostgreSQL/PGlite integration tests, calculation/validation regression, K-Ruoka mapper/service, cancellation/debounce and translation key parity. |
| `npm run test:core` | Passed: 37 native core cases. These overlap the main test coverage and should not be summed as independent cases. |
| `npm run check:source` | Passed. This supplemental source/import check is not a substitute for lint/type/build checks. |
| `npm run build` | Successful Vite + Next.js production builds were completed, including after the React/Vue bridge change. The latest repeat was blocked during Next output creation by Windows `EPERM`; the final Vue bundle compiled successfully. |
| `npm run check` | A complete successful run was recorded. In the latest repeats lint, typecheck and all 94 tests passed, but the final Next build step hit the environment `EPERM` below. |

Repeated builds intermittently hit Windows `EPERM` while creating generated `.next/server/app` or `.next/static/chunks/app` directories. Moving generated output to an ignored backup and building into a fresh `.next` permitted a complete successful run, but the failure recurred later, including in a separate writable build directory. The environment restriction is **not resolved**. No application source or diary records were removed. The last successful server build was restored; the final Vue entry and chunks were rebuilt successfully. The server source has not changed since that successful build; the final change after it was a Vue presentation class and an additional missing-price browser assertion.

## Browser verification completed

Because local network connections are blocked here, the installed system Chrome was run headlessly with Playwright request interception. Built application modules and test HTML were supplied from local files; no application production fallback or synthetic live product mode was added.

Three focused diagnostic runs completed:

1. **React/Vue boundary:** React hydration of the actual `VueMount` component, then the exported Vue mount, then language switching. No hydration errors, uncaught JavaScript errors or console errors in this successful path.
2. **Product UI:** initial state without an API search, Finnish/English product names and prices, preference persistence after reload, conditional/Plussa display, comparison Dialog, pagination, empty results and API failure. Viewports 360, 390, 768 and 1440 px were checked for horizontal overflow and visually inspected using screenshots; mobile/desktop navigation visibility was asserted. Long product names, missing images and missing prices were included, with explicit checks that missing prices do not appear as zero. Intentionally broken image responses (404) and the API error case (502) produce expected browser resource messages; there were no uncaught application errors.
3. **Existing diary UI and services:** food create/edit, saved nutrition snapshots, activity create/edit with unknown weight, statistics grouping/chart/table, legacy nutrition comparison, preference persistence, entry deletion dialogs and account deletion against a disposable in-memory PGlite database. Browser requests called the real `handleApi` service with a test identity; only session delivery was intercepted. No uncaught application JavaScript errors remained.

These targeted runs do **not** establish end-to-end Next.js HTTP routing, Google OAuth, production database networking or live K-Ruoka accuracy. The reusable normal browser journeys are in `tests/e2e/journeys.spec.ts` and `tests/e2e/catalog.spec.ts`; the diagnostic adaptation was kept outside production source.

## Blocked or not verified

- `npm run test:e2e` was started but could not complete normal server-based verification. Node loopback HTTP requests return `EACCES`; system Chrome navigation returned `ERR_NETWORK_ACCESS_DENIED`; the in-app browser timed out reaching the same local server. The attempted run was interrupted after establishing the environment blocker. The environment's Playwright-managed Chromium executable is also absent; system Chrome was available for the intercepted diagnostic runs.
- A direct Node request to the supplied K-Ruoka URL failed DNS resolution (`ENOTFOUND`). Browser navigation to the example API URL ended on K-Ruoka's homepage, not a JSON response. The example attachment was not present. No real response schema, CORS headers, offer code meanings, deposit inclusion, stock channel contract or actual prices were certified.
- Real Google OAuth and production PostgreSQL connectivity were not tested in this change.
- No accessibility audit, WCAG test or production-readiness audit was performed, as requested.

## Repeat in an unrestricted environment

Run `npm ci`, `npm run check`, `npm run test:core`, `npx playwright install chromium` and `npm run test:e2e`. The normal E2E configuration uses its own disposable PGlite path, guarded test sessions and loopback port 3100. It must not use personal or production records.

Then exercise `/` with the real upstream, capture a real response and validate the conservative mapper branches and pricing semantics. Run normal Google sign-in/sign-out with the actual configured redirect origin. See [the Finnish report](PRODUCT_SEARCH_IMPLEMENTATION.fi.md) for the remaining P0/P1/P2 work.
