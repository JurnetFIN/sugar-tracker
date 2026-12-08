# SugarTracker

Vue 3 / PrimeVue 4 application for searching and comparing products and store-specific prices. Finnish is the default language; English is available without reloading. The existing optional food/activity diary, nutrition comparison and statistics are retained.

Next.js remains the HTTP/API and NextAuth server. PostgreSQL repositories, historical snapshots and calculation functions are reused. The application is not an online shop or an official Kela service.

**Verification and limitations:** see [actual results](docs/TESTING.md) and the [Finnish implementation report](docs/PRODUCT_SEARCH_IMPLEMENTATION.fi.md). S-kaupat product mapping uses the real response supplied by the user. Independent live requests are blocked by DNS in the execution environment. Campaign conditions and stock semantics are not yet verified. No synthetic data is substituted into live product search.

## Run locally

Use Node.js 22.18+ or Node.js 24, with npm. Run from this project directory:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:3000. Product search is public and does not require a diary account or database connection. It requires server-side network access to api.s-kaupat.fi. Set SKAUPAT_STORE_ID in .env to change the initial store; the current store identifier can also be edited in the search form.

The Vue build is generated in public/client. The development script builds and watches Vue files, then starts Next.js. Reload the browser after UI changes; this deliberately small integration does not provide Vue HMR. Do not run production builds and development servers against the same .next directory concurrently.

## Optional existing diary

Configure DATABASE_URL, verified TLS settings, NEXTAUTH_URL, NEXTAUTH_SECRET and Google OAuth credentials using [.env.example](.env.example) and [deployment instructions](docs/DEPLOYMENT.md). Never commit credentials. Generate a session secret using Node's crypto.randomBytes, not a public example value.

```powershell
npm run db:check
npm run db:migrate
```

Google's redirect URI must exactly match your origin, for example http://localhost:3000/api/auth/callback/google. The existing email verification, database sessions, origin checks and ownership validation are preserved. Do not mix localhost and 127.0.0.1 for normal OAuth use.

PGlite remains an optional development-only database (DATABASE_MODE=pglite, PGLITE_PATH=.local/dev-db). It is rejected in production and on Vercel. A local test login at /dev-login is available only when the existing non-production E2E_AUTH/E2E_SECRET guards permit it. Use disposable data. The optional db:seed command creates only a fictional test account.

**The legacy diary nutrition catalogue remains fictional.** It is isolated under backend/fixtures and clearly labelled. It is not connected to live S-kaupat products and must not be used as real nutritional information. Existing diary records retain their saved snapshots; no schema migration or record deletion was introduced.

## Check and build

```powershell
npm run check
npm run test:core
npx playwright install chromium
npm run test:e2e
npm start
```

check runs lint, TypeScript/SFC checks, unit/integration tests and the Vue + Next production build. start requires a successful production build; real PostgreSQL and authentication configuration are needed for private diary features. The E2E suite creates a separate disposable PGlite database and does not use your regular database for persistence.

The SFC checker validates compiler output and TypeScript scripts; it does not provide complete vue-tsc template prop inference. See the report for the small custom build adapter and the recommended tooling simplification.

## Structure

| Directory | Responsibility |
| --- | --- |
| app/ | Next.js HTTP/page shell and route handlers |
| frontend/ | Vue views, components, composables, locales and browser services |
| themes/ | Shared design tokens, PrimeVue 4 preset and layout CSS |
| backend/ | Authentication, validation, SQL, calculations and product adapters |
| tests/ | Unit/integration/E2E tests; captured product fields and explicitly synthetic test cases |
| scripts/ | Build/check helpers, migrations and optional development seed |

- [Architecture](docs/ARCHITECTURE.md)
- [Product contract, normalization and limits](docs/PRODUCT_DATA.md)
- [Actual verification results](docs/TESTING.md)
- [Finnish implementation report and P0/P1/P2 recommendations](docs/PRODUCT_SEARCH_IMPLEMENTATION.fi.md)
- [Existing database](docs/DATABASE.md), [API](docs/API.md), [calculations](docs/CALCULATIONS.md), [privacy](docs/SECURITY_PRIVACY.md), [deployment](docs/DEPLOYMENT.md)
