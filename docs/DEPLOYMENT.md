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
| `KRUOKA_STORE_ID` | `N106` or the initial store you want |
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
2. `/api/catalog/products?q=kola&storeId=N106&language=fi&offset=0&limit=24` returns product data or an explicit provider error.
3. If diary features are configured, Google sign-in returns successfully, preferences save, and sign-out works.
4. `/dev-login` and `/api/test-session` are unavailable on Vercel.

## K-Ruoka 502/403: deployment is not an upstream access fix

The adapter's request method was corrected from GET to **POST**, as confirmed by the user's browser POST/200 screenshot. Search parameters remain in the URL; no request body was supplied in the demonstrated contract. The app's own API route remains GET. The original 403 was a response to the wrong upstream method, before product normalization, and did not establish that the corrected POST is denied. It was not a browser CORS failure.

The subsequent user retest confirmed that the **corrected backend POST also receives HTTP 403**, while the browser request succeeds. Live product access is still unresolved. The browser's Cloudflare clearance cookie is consistent with a browser-session/challenge restriction; that is an inference, not identification of the exact denial rule. Browser clearance is tied to its visitor/device ([Cloudflare documentation](https://developers.cloudflare.com/cloudflare-challenges/concepts/clearance/)); copying that cookie is not a reliable server integration.

The API now distinguishes it:

```json
{"error":{"code":"UPSTREAM_FORBIDDEN","reason":"HTTP_STATUS","upstreamStatus":403}}
```

If the corrected POST is still refused, both UI languages explain that refusal. No fictional fallback data is supplied. Inspect **Vercel → Logs** for the sanitized `K-Ruoka search failed` entry. The response and log include only stable diagnostics, never the upstream body, credentials or application-logged search terms.

| Diagnostic | Meaning/action |
| --- | --- |
| `HTTP_STATUS`, `upstreamStatus: 403` | K-Ruoka refused the backend request. Confirm a supported endpoint/access arrangement with the data provider. |
| `NETWORK`, `networkCode: ENOTFOUND` | Server DNS lookup failed; investigate that runtime's network/DNS. |
| `NETWORK` with a TLS code | Check the runtime's trusted CA configuration; retain certificate verification. |
| `REDIRECT` | The endpoint redirected instead of returning the expected JSON. Confirm the current API endpoint. |
| `CONTENT_TYPE`, `INVALID_JSON`, `ENVELOPE`, `PRODUCTS` | The received response does not satisfy the supported product contract. |
| `TIMEOUT` | The upstream request exceeded its ten-second deadline. |

For a direct local diagnostic:

```powershell
npm run diagnose:kruoka
```

Deploying to Vercel changes the requesting server/network, but does not grant K-Ruoka access. If the deployed request is also refused, live product search remains unavailable until the provider access/endpoint issue is resolved. No unverified API key, browser-cookie replay or scraping fallback was added.

## Official references

- [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel JSON configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- [Vercel environment variables](https://vercel.com/docs/environment-variables)
- [NextAuth v4 deployment](https://next-auth.js.org/deployment)
- [Google OAuth web applications](https://developers.google.com/identity/protocols/oauth2/web-server)
