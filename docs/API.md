# API

All application endpoints require a valid NextAuth database session, including product search and activity definitions. Responses are private, no-store JSON. Route files live under `app/api`; `backend/services/api.ts` owns validation and dispatch. The session service is checked before the repository is opened.

Success: `{ "data": ... }`. Failure: `{ "error": { "code": "VALIDATION", "message": "Check the submitted fields.", "fields": [{"field":"quantity","message":"..."}] } }`. Field details are present for validation errors only. No query strings, stack traces or database messages are returned.

Mutations require `Origin` exactly matching `NEXTAUTH_URL` (or request origin for unconfigured local development). JSON bodies use `Content-Type: application/json` and are limited to 16 KiB. Unknown fields, including `userId`, are rejected. NextAuth's own endpoints use its CSRF flow instead.

| Method | Endpoint | Input | Success |
| --- | --- | --- | --- |
| GET | `/api/products?q=yogurt` | Optional query ≤100 characters | `{ products: Product[], mode: "local", notice: string }` |
| GET | `/api/activity-types` | None | Array of code, name, MET and source definitions |
| GET | `/api/foods?from=2026-11-01&to=2026-11-29` | Inclusive YYYY-MM-DD range | Food entry array |
| POST | `/api/foods` | `{productId, quantity, unit, date}` | 201, saved entry with nutrition snapshot |
| PATCH | `/api/foods/:id` | `{quantity, date}` | Updated entry; nutrition snapshot unchanged |
| DELETE | `/api/foods/:id` | None | `{deleted:true}` |
| GET | `/api/activities?from=...&to=...` | Inclusive date range | Activity array |
| POST | `/api/activities` | `{activityCode, minutes, date, weightKg, intensity}` | 201, saved activity/MET/weight snapshot |
| PATCH | `/api/activities/:id` | Same full shape as create | Updated activity |
| DELETE | `/api/activities/:id` | None | `{deleted:true}` |
| GET | `/api/statistics?from=...&to=...` | Inclusive date range | `{daily, weekly, topProducts}` |
| GET | `/api/preferences` | None | `{weightKg:number|null}` |
| PATCH | `/api/preferences` | `{weightKg:number|null}` | Saved preferences |
| DELETE | `/api/account` | `{confirmation:"DELETE"}` | `{deleted:true}`, sessions/data cascade removed |

Default range: last 30 UTC calendar days, ending today. Frontend always sends explicit dates using the user's browser calendar. Ranges have at most 367 inclusive days. IDs are UUIDs. Dates are 1900–2100 inclusive. Quantities: >0, ≤100000. Durations: >0, ≤1440 minutes. Weight: null or 10–500 kg. Intensity: null, `light`, `moderate`, `vigorous`; it does not modify the selected MET value.

Food entry:

```json
{"id":"UUID","date":"2026-11-29","quantity":150,"product":{"id":"demo-yogurt","name":"Example berry yogurt / marjajogurtti","unit":"g","sugarPer100":11,"energyPer100":95,"source":"Fictional local example"}}
```

This is an explicitly fictional API example, not nutrition for a real product. Nutrition values are numbers or null; omitted or malformed provider fields are rejected. Energy per 100 is kcal, sugars per 100 are grams, label basis is either 100 g or 100 ml.

Day/week statistics carry `date`, nullable `sugar`, `foodEnergy`, `activityEnergy`, numeric `activityMinutes`, entry counts and separate missing-field counts. Weekly buckets start Monday; boundary weeks include only the selected dates. Known subtotals may be incomplete. A null total has no known values. No net calories, free-sugar estimate or offset is produced.

Common status codes: 400 invalid body/range/units; 401 missing or expired session; 403 origin/test-secret mismatch; 404 unavailable endpoint, nonexistent or unowned record; 405 unsupported HTTP method; 413 oversized body; 415 content type; 500 application/database operation failure; 503 session lookup unavailable. Unsupported resource/method combinations may return 404. Returning the same 404 for missing and unowned IDs avoids disclosing another user's record existence.

## Auth and local test endpoints

NextAuth manages `/api/auth/signin`, `/api/auth/signin/google`, `/api/auth/callback/google`, `/api/auth/session`, `/api/auth/csrf` and `/api/auth/signout`. Use the NextAuth client helpers rather than handcrafting OAuth exchanges. [Official REST behaviour](https://next-auth.js.org/getting-started/rest-api).

`POST /api/test-session` exists for local testing only: explicit test flag, secret ≥32 characters supplied in `x-test-secret`, same origin, no production and no Vercel. It opens a one-hour session for a fictional `.invalid` account. It returns 404 outside this guarded mode. Never expose a development server to untrusted networks with test mode enabled.
