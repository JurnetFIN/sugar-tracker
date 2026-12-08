# Requirements and traceability

Primary source actually available: the user's detailed Sugar Tracker implementation request. The proposal PDF was referenced but was not readable in the workspace or through an approved attachment reference. This matrix therefore traces the **request**, not an independently reviewed proposal. A PDF comparison is pending and may reveal requirements or exclusions requiring changes.

Statuses distinguish code presence from execution evidence. **Implemented / unverified** means source and tests exist but relevant dependencies or live configuration were unavailable. The full v0.1.0 definition of done is **not yet verified**: production build and full test suite could not run.

| ID | Requirement | Implementation files | Verification | Status |
| --- | --- | --- | --- | --- |
| R01 | Proposal analysis and scope | This document, ARCHITECTURE.md | Requires readable proposal PDF | Blocked |
| R02 | Single Next.js/TS/Tailwind app, English UI | `app/`, `frontend/`, root configs | Type/lint/build attempted; dependencies absent | Implemented / unverified |
| R03 | Google login/logout, persistent accounts | `backend/auth/options.ts`, `adapter.ts`, `app/api/auth/` | Adapter integration tests; manual Google release check | Implemented / OAuth unverified |
| R04 | Secure sessions, page/API protection | `app/(app)/layout.tsx`, `app/api/[...path]/route.ts`, auth adapter | API/session integration tests; production guard core checks executed | Implemented / partly checked |
| R05 | Server-derived user isolation | `backend/services/api.ts`, `repositories/diary.ts` | Integration read/edit/delete isolation for food/activity | Implemented / unexecuted |
| R06 | Product-provider feasibility/permission | PRODUCT_DATA.md, `backend/integrations/products.ts` | Official portal review; no contract supplied | Findings documented; live blocked |
| R07 | Bilingual Finnish grocery search fallback | Local product provider, `frontend/components/food-diary.tsx` | Provider integration; Playwright search journey | Fictional fallback implemented / unexecuted |
| R08 | Product names and available nutrition | Product model/schema, food/comparison UI | Normalization unit tests; missing-data cases | Implemented / pure missing-data math checked |
| R09 | g/ml quantities and incompatible-unit handling | `backend/calculations/index.ts`, food schema/UI | Core cases for portions and unit mismatch | 37-test core suite passed |
| R10 | Consumption dates and food CRUD | Food repository, API service and diary UI | Integration CRUD; Playwright CRUD | Implemented / unexecuted |
| R11 | Immutable historical nutrition snapshots | Migration, repository `createFood`/`updateFood` | Integration catalogue-change/snapshot test | Implemented / unexecuted |
| R12 | Missing nutrition remains unknown | Schemas, calculations, aggregation, UI notices | Core null/zero and known-subtotal cases | Pure calculations checked; UI unverified |
| R13 | Manual activity type/duration/date/intensity | `backend/integrations/activities.ts`, activity schema/repository/UI | Integration and Playwright activity CRUD | Implemented / unexecuted |
| R14 | Optional weight and MET snapshots | Activity repository, preferences API/UI | Weight snapshot integration test; core estimates | Pure calculations checked; persistence unverified |
| R15 | MET source and limitations | CALCULATIONS.md, activity UI, privacy page | Codes/values reviewed against Compendium tables | Source documented; no clinical validation |
| R16 | Dashboard daily/weekly trends and totals | `backend/calculations/statistics.ts`, statistics UI | Core aggregation tests; Playwright chart/table journey | Pure aggregation checked; UI unverified |
| R17 | Sugar contributors and missing states | Statistics aggregation and UI | Core ranking/null cases; manual UI checks planned | Implemented / partly checked |
| R18 | Product comparison and teaspoons | `frontend/components/comparison.tsx`, calculations | Core conversion cases; Playwright g/ml comparison | Pure math checked; UI unverified |
| R19 | Distinguish total food energy/sugar energy/activity | Calculation API and separate UI metrics | Core independent-energy checks; content review | Implemented; no offset feature |
| R20 | Settings, individual and account deletion | Settings/diary UI, API/repository, FK cascades | Integration account/session cascade; Playwright delete | Implemented / unexecuted |
| R21 | Privacy/purpose, total vs free sugars | `app/privacy/page.tsx`, SECURITY_PRIVACY.md, CALCULATIONS.md | Content review, WHO source | Implemented; operator legal details pending |
| R22 | Responsive accessible UI and reusable components | Root layout/CSS, `frontend/components/`, hooks | Labels/focus/native confirmations in code; Playwright mobile test | Implemented / visual/a11y audit pending |
| R23 | PostgreSQL schema, migrations, indexes, seeds | `backend/database/`, `scripts/` | PGlite integration migration/constraint tests | Implemented / unexecuted |
| R24 | Server validation and consistent errors | Schemas, API readJson/origin/dispatch | Schema/API integration tests; 16 KiB boundary | Implemented / unexecuted |
| R25 | Parameterized SQL, private secrets, production TLS | Repositories, client, `.env.example` | Source review; real-server smoke required | Implemented / live network unverified |
| R26 | Timeouts and fallback | Product boundary, `withFallback`, DB configuration | Provider timeout/failure tests | Generic fallback implemented; live HTTP adapter blocked |
| R27 | Serverless connection management | Database singleton pool, Vercel pool attachment | Official docs review; load testing planned | Implemented / deployment unverified |
| R28 | Unit/integration/E2E and CI | `tests/`, `vitest.config.ts`, Playwright config, workflow | Native 37/37; remaining tools unavailable | Partly executed |
| R29 | README and deployment reproducibility | README.md, DEPLOYMENT.md | Official docs checked; no actual deploy | Written / deployment unverified |
| R30 | Architecture/database/API/methodology docs | ARCHITECTURE.md, DATABASE.md, API.md, CALCULATIONS.md | Source cross-reference review | Completed documentation |
| R31 | Evaluation plans, limits, recommendations | EVALUATION.md, IMPLEMENTATION_REPORT.md | No studies fabricated | Plans only |
| R32 | No excluded features or external publication | Repository scope | No barcode/AI/wearables/social/automatic assessment; no push/deploy/server changes | Respected |

## Assumptions and deviations

- Root `app/` is used instead of `frontend/app/` for conventional Next.js/Vercel root discovery. UI modules stay in `frontend/`; backend remains separate within the one deployment.
- A small `pg` repository layer is selected rather than an ORM. Explicit SQL constraints/migrations and a custom NextAuth adapter keep a single persistence mechanism.
- Stable NextAuth v4 is selected because v5 was still documented as beta. The Next.js 15 maintenance line avoids adopting Next.js 16 API changes in this iteration; installed compatibility is still a release gate.
- No live product contract is invented. Fictional examples make all software journeys possible, but do not make this a useful real-nutrition catalogue. An authorized live provider is a remaining integration.
- Default weight is applied to new activity form inputs, then stored with each entry. Perceived intensity does not multiply MET; the selected published activity type supplies MET.
- User-chosen dates use calendar-day semantics; weeks start Monday. No timezone preference is stored.
- No analytics, calorie netting, personalized targets, health scores or medical recommendations.

## Final proposal review checklist

Once the PDF is readable: extract its objectives, exact stack, formulas, scope/exclusions, academic evaluation requirements and referenced APIs; compare each section to this matrix; record any material conflict before changing scope; verify sources and complete the full installation/test/build/OAuth/database checks. Do not claim proposal conformity until that review has occurred.
