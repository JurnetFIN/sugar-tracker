# Unreleased: Vue product search

## S-kaupat provider replacement

- Fixed CloudFront 403 by including the public Origin/client header set verified in the user's live comparison (22 mapped products). Added a configurable client version and safe denial diagnostics.
- Replaced the blocked K-Ruoka adapter with the user-supplied S-kaupat persisted GraphQL GET operation.
- Added captured-response mapping, total-based pagination, GraphQL error diagnostics and configurable S-kaupat store/hash.
- Preserved returned prices and separate deposit information; no stock, nutrition, campaign conditions or translations are invented.
- Updated both UI languages, privacy text, tests and deployment configuration guidance.

- Migrated application views to Vue 3, Vue I18n fi/en and PrimeVue 4.
- Added a centralized independent theme and responsive product rows/comparison.
- Implemented cancellable, cached, paged K-Ruoka server integration and a normalized product model.
- Kept the existing diary backend and isolated its fictional examples; removed obsolete live-provider fallback.
- Added contract/search/localization tests and updated browser journeys. Live upstream and full HTTP verification remain restricted; see docs/TESTING.md.

# Changelog

### Local Aiven configuration follow-up — 2026-11-29

- Converted the user-supplied JDBC connection into an ignored local Node PostgreSQL URL with verified TLS and CA-file support.
- Repaired multiline CA configuration; no credentials or certificate contents were added to tracked source.
- Fixed auth-adapter parameter typing, PostgreSQL generic typing and the PostCSS lint warning.
- Added sanitized `db:check` diagnostics and a Windows-compatible test temporary-directory wrapper.
- Production build and type/lint checks pass; all 80 unit/integration tests pass. Aiven migrations remain blocked by DNS, and local HTTP/browser verification is blocked by environment networking.

## 0.1.0 — 2026-11-29

### Added

- Next.js/TypeScript/Tailwind application with responsive diary, dashboard, statistics, comparison and privacy/settings screens.
- Google OAuth through stable NextAuth v4, custom PostgreSQL account/session adapter and server-derived record ownership.
- PostgreSQL schema, explicit migrations, constraints/indexes and fictional development seed; optional Docker/PGlite development options.
- Food/activity CRUD, nutrition/MET/weight snapshots, nullable nutrition and independent tested calculations.
- Published MET activity catalogue and explicitly fictional bilingual product-provider fallback.
- Daily/weekly aggregation, contributors, interactive chart controls and exact-data tables without calorie balancing or sugar offsets.
- Optional weight preferences, individual deletion and cascading account deletion with session revocation.
- Unit/integration/E2E sources, dependency-free core suite and GitHub Actions workflow.
- Architecture, API, database, methodology, feasibility, privacy, deployment, traceability and planned evaluation documentation.

### Verification limitations

- 37 core tests executed successfully; remaining tests, lint, type checks and production build could not start because npm dependencies could not be downloaded.
- No lockfile generated; first networked install and full checks are required before release.
- Proposal PDF contents, Google OAuth, real PostgreSQL connectivity and Vercel deployment remain unverified.
- Live K-Ruoka integration awaits an approved API contract and permission; no live API structures or real nutritional values were invented.
