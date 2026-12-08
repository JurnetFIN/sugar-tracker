# Architecture

The application UI is Vue 3 with Composition API, Vue I18n and PrimeVue 4. Next.js remains the HTTP server, NextAuth host and thin page shell. The user's explicit choice was to migrate the whole UI to Vue while retaining working backend logic.

| Boundary | Responsibility |
| --- | --- |
| frontend/views and components | Product browsing and existing personal diary views. No upstream response traversal. |
| frontend/composables | Cancellable resources, 400 ms search debounce, formatting and UI request state. |
| frontend/locales | fi/en UI messages and PrimeVue control localization. |
| themes | Single source for application visual values; independent PrimeVue 4 preset and responsive layout CSS. |
| app/api/catalog/products | Public validated same-origin proxy for product search. No diary database required. |
| backend/integrations/skaupat | Fixed upstream configuration, cancellation/timeout/cache, conservative mapper. |
| backend/models/catalog | Small normalized product model and offer/locale rules, reusable by future chain adapters. |
| Existing diary services | Authenticated ownership-scoped SQL operations, strict Zod bodies, origin checks and historical snapshots. |

Vite builds the Vue entry and lazy view chunks into public/client. Next pages pass non-sensitive configuration to a tiny React bridge. Its effect imports the entry and mounts Vue into an empty container after React hydration, with cleanup on unmount. React never manages the Vue container's children. Normal navigation uses URLs and full document navigation; language changes are reactive and do not navigate. React remains as a framework requirement in this bridge, server shell and error boundary. The cost of two runtimes is a documented tradeoff, not a claim of an entirely Vue-only deployment stack.

The custom SFC build adapter uses the official Vue compiler with inline templates. It does not ship a template compiler requirement for the application SFCs to browsers. The checker compiles SFCs then runs TypeScript with shared root directories. It is narrower than vue-tsc; adopting official Vite Vue / vue-tsc tooling is the first build-tool simplification when dependency downloads are available.

The provider cache is process-local, bounded to 100 query keys with a 60 s lifetime. Keys include store, query, language, limit and offset. Aborted requests do not overwrite newer client state; HTTP timeout actually aborts fetch. No external cache service or provider framework was added.

The old fictional diary catalogue is separate from real product search. Historical nutrition snapshots, activity MET/weight snapshots, nullable subtotals, Monday-based weekly aggregation and optional weight retain their original semantics. S-kaupat prices do not become diary nutrition. No database migration is needed for this change.

Authentication still uses NextAuth v4 Google OAuth and database sessions. The existing verified-email rule, TLS configuration, ownership filters, parameterized SQL, mutation origin validation and guarded non-production test login remain. The public product route is intentionally independent from personal diary authentication.

Current constraints and technical debt are detailed in [the implementation report](PRODUCT_SEARCH_IMPLEMENTATION.fi.md). S-kaupat mapping is based on the real response and headers supplied by the user. Independent live access remains blocked by execution-environment DNS. Production database networking and Google OAuth remain unverified.
