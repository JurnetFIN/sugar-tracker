# Deploy SugarTracker to Vercel

This project deploys as **Next.js**, with a Vue frontend built by Vite. `npm run build` first generates `public/client`, then builds the Next.js server. `vercel.json` selects the framework and full build command. No deployment was performed by writing these instructions.

## 1. Prepare source and database

Commit the source, `package-lock.json` and `vercel.json` to your Git repository and push it to GitHub. Keep `.env`, `.local`, certificates and credentials out of Git. The generated `public/client` and `.next` directories are built during deployment.

Run the checks on your machine, with the development server stopped before a production build:

```powershell
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The public product search does not need a database or Google account. The existing personal diary requires a reachable PostgreSQL server and Google OAuth configuration. PGlite is development-only and is explicitly refused in production/on Vercel.

For diary features, configure the intended production PostgreSQL database locally using your migration identity and verified TLS, then run `npm run db:migrate` once from a trusted machine. The runtime database identity needs access to the application tables. Do not seed production. Migrations are not included in the Vercel build or API requests.

## 2. Import the project

In [Vercel](https://vercel.com/new), select **Add New → Project**, connect/import the GitHub repository and use:

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | Repository root (`.`) |
| Node.js version | 24.x, compatible with the project's `>=22.18.0 <25` engine range |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | Leave the framework default (`.next`) |

The checked-in `vercel.json` supplies the framework/install/build settings. The root must contain `package.json`, `app`, `frontend`, `backend` and `themes`. This application uses server route handlers; it is not a static export.

## 3. Set environment variables

Set these in **Project Settings → Environment Variables** for **Production**:

| Variable | Value |
| --- | --- |
| `SKAUPAT_STORE_ID` | `513971200` or the initial store you want |
| `NEXTAUTH_URL` | Your canonical URL, e.g. `https://sugar-tracker.vercel.app` |
| `NEXTAUTH_SECRET` | A fresh random production secret; use the generation command below |
| `DATABASE_MODE` | `postgres`, for diary features |
| `DATABASE_URL` | Reachable production PostgreSQL/runtime-role connection URL, for diary features |
| `DATABASE_SSL` | `true`, for diary features |
| `DATABASE_CA_CERT` | CA certificate PEM if your database provider requires a private/custom CA; otherwise omit |
| `DATABASE_POOL_MAX` | `5` initially; this limit is per running application instance |
| `GOOGLE_CLIENT_ID` | Google web OAuth client ID, for diary sign-in |
| `GOOGLE_CLIENT_SECRET` | Matching Google client secret, for diary sign-in |
| `E2E_AUTH` | `false` or omitted |

Generate a secret locally:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Omit `E2E_SECRET`, `PGLITE_PATH` and `DATABASE_CA_FILE` on Vercel. A local certificate file path is not a deployed certificate; use the PEM environment variable if necessary. The obsolete `PRODUCT_PROVIDER` switch is not used. Do not set `NEXT_PUBLIC_*` for secrets or manually override Vercel's `NODE_ENV`/`VERCEL` variables.

Your database URL must point to a host reachable from Vercel, not `localhost` or a private LAN address. Keep certificate verification enabled. This application rejects `sslmode`, `sslcert`, `sslkey` and `sslrootcert` URL query parameters; configure TLS with the variables above. See [DATABASE.md](DATABASE.md) for the schema and [the driver TLS documentation](https://node-postgres.com/features/ssl).

Production and Preview variables are separate. Use a separate database/OAuth configuration for a preview that needs personal diary features. A production `NEXTAUTH_URL` must match the browser's production origin because mutations enforce same-origin requests.

## 4. Configure Google OAuth

For the production web client in Google Cloud, register the JavaScript origin:

```text
https://YOUR_APP_DOMAIN
```

Register this exact authorized redirect URI:

```text
https://YOUR_APP_DOMAIN/api/auth/callback/google
```

Replace `YOUR_APP_DOMAIN` with the stable Vercel/custom domain and use that same origin in `NEXTAUTH_URL`. Configure consent/audience/test users as required by your Google project. Ephemeral preview URLs need their own registered callback; wildcard callbacks are not a substitute.

## 5. Deploy and check

Select **Deploy**. After changing environment variables or adding the production OAuth configuration, **Redeploy** so the new deployment receives them.

Check:

1. `/` renders, FI/EN switching works, and `/client/app.js` loads.
2. `/api/catalog/products?q=kola&storeId=513971200&language=fi&offset=0&limit=24` returns product data or an explicit provider error.
3. If diary features are configured, Google sign-in returns successfully, preferences save, and sign-out works.
4. `/dev-login` and `/api/test-session` are unavailable on Vercel.

## S-kaupat product search

The catalog adapter uses GET https://api.s-kaupat.fi/ with the user-supplied RemoteFilteredProducts persisted GraphQL operation. The browser continues to call the same-origin /api/catalog/products route. This avoids depending on browser CORS permission: the observed upstream allows the S-kaupat website origin, not arbitrary app origins.

Set SKAUPAT_STORE_ID=513971200, or another valid S-kaupat store identifier. The previous KRUOKA_STORE_ID is no longer used. Optionally set SKAUPAT_QUERY_HASH if the provider replaces its public persisted operation. Its default comes from the successful request supplied by the user; it is not a credential. The adapter now includes the supplied public Origin/client headers after a controlled local comparison: without them CloudFront returned 403; with them the Node service returned 22 products. The observed client version is a config default; SKAUPAT_CLIENT_VERSION can override it if the provider changes its contract. No additional environment variable is needed for the current fix. Browser cookies and authentication headers are not needed for this tested request.

The undocumented persisted query can expire or change. A GraphQL PERSISTED_QUERY_NOT_FOUND error becomes QUERY_UNAVAILABLE with reason PERSISTED_QUERY, even if the HTTP status is 200. Obtain a current supported public search operation before updating the hash; no automatic browser scraping, invented query fallback or authentication replay is used. Deployments remain dependent on provider/network access.

Inspect Vercel Logs for sanitized S-kaupat search failed entries. Other diagnostics distinguish HTTP_STATUS, NETWORK (including ENOTFOUND), TIMEOUT, REDIRECT, CONTENT_TYPE, INVALID_JSON, ENVELOPE, STORE, PAGINATION, PRODUCTS and GRAPHQL. Provider response bodies, credentials and arbitrary error text are not returned or logged by the adapter.

Run a direct local diagnostic, which loads your local .env:

```powershell
npm run diagnose:skaupat
```

An optional `npm run diagnose:skaupat -- --compare` now compares the application request against variants omitting Origin, client identification, or the complete context. These four read-only probes are explicit diagnostics, not automatic production retries. Denials report finite responseType, responseEdge and denialKind classifications without printing response bodies.

The supplied real response is the basis for mapping and fixture checks. The user confirmed successful live Node service access with the tested header set. Independent calls from the agent environment remain DNS-blocked (ENOTFOUND), and Vercel connectivity is not yet certified.

## Official references

- [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel JSON configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- [Vercel environment variables](https://vercel.com/docs/environment-variables)
- [NextAuth v4 deployment](https://next-auth.js.org/deployment)
- [Google OAuth web applications](https://developers.google.com/identity/protocols/oauth2/web-server)
