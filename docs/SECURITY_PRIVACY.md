# Security and privacy

## Implemented controls

- NextAuth's Google OAuth flow, provider state/PKCE defaults and CSRF-protected auth endpoints; only verified Google email profiles are admitted. No passwords are collected.
- Opaque database sessions, HttpOnly cookies managed by NextAuth, secure-cookie behaviour on HTTPS, seven-day session expiry and revocation on sign-out/account deletion.
- Protected page layout and independent per-request API authentication. Repository ownership is always the server session user ID; SQL predicates include that ID for reads, changes and deletions.
- Strict Zod schemas, calendar/range/UUID/unit/numeric checks, JSON content-type enforcement, 16 KiB streaming request-body limit, mutation Origin validation and no permissive CORS configuration.
- Parameterized SQL for user values, database constraints, foreign-key cascades and user/date indexes. SQL identifiers in repository methods are static. Migration filenames and files are trusted checked-in source.
- Production verified TLS and connection timeouts, no unverified-certificate escape switch, no sensitive exception text in responses/logs. Secrets stay in environment variables and are never sent as client props.
- Minimal Google scopes and no retained access/refresh tokens. No analytics, advertising, geolocation, cameras or microphones.
- Response headers for MIME sniffing, framing, referrer and permissions. A limited CSP restricts frame ancestors, base URI and form destinations. It is not a full script-source policy.
- Test auth requires a separate local secret and is denied in production or on Vercel regardless of flags. Embedded database and seed also refuse production. Test sessions use the real database session mechanism.

## Data inventory

| Data | Purpose | Storage / deletion |
| --- | --- | --- |
| Google provider subject, name, email, profile image URL | Persistent account and sign-in | PostgreSQL users/accounts; account deletion cascades |
| Opaque session token and expiry | Session lookup/revocation | HttpOnly cookie and database; sign-out deletes DB row, expiry checked |
| Food dates, amounts, nutrition/source snapshots | Personal diary and reproducible totals | PostgreSQL; individual or account deletion |
| Activity dates, type, duration, optional perceived intensity and weight | Diary and population-based estimates | PostgreSQL; individual or account deletion |
| Optional default weight | Prefill new activity forms | Preferences; can remove with blank value or delete account |

The profile image URL is retained by the auth adapter but the UI renders initials, avoiding additional profile-image requests. Diary data can reveal personal habits; treat it as sensitive even though the app is educational. Do not store medical diagnoses or use the fictional fixture account for real personal data.

Account deletion removes the active database parent and dependent records through a single cascading statement. Existing session records disappear, so other signed-in devices lose access on their next request. Backups, infrastructure logs and Google account authorization are separate: the operator must manage retention, and users may revoke app access in their Google account. App account deletion does not delete the Google account.

## Operational requirements before public use

The operator must supply their real identity/contact, applicable lawful basis, data-subject request procedures, retention schedule, backup expiry, processor/subprocessor arrangements, applicable transfer considerations and a breach-response process. The public privacy page describes current technical behaviour but is not a legal compliance certification. No formal GDPR compliance, legal audit or clinical validation is claimed.

Use separate database roles for migrations/runtime, least privilege, verified TLS, isolated preview data, reliable backups and tested restoration. Restrict database networking according to the actual infrastructure. Review Vercel/Google logging and retention policies. Do not publish the proposal, real accounts, diary records, private certificates or secrets. `.gitignore` is a convenience rather than a secret scanner.

## Remaining limitations and threat boundaries

- Installation, dependency audit, full type/lint/build verification, real OAuth login and deployment have not completed in this environment. Do not consider this a security-tested release.
- Isolation is application-enforced; no PostgreSQL row-level security. A leaked app database credential can access all rows for this app.
- No distributed request-rate limiter, active abuse monitoring or full nonce-based script CSP. Deployment-level rate controls and a validated CSP are follow-up work before untrusted public access.
- No automatic data-export UI, recovery grace period, backup purge job, operator contact details or scheduled expired-session cleanup. Access/export requests require operator action for this iteration.
- The local test login is an explicit development tool. Bind dev servers to loopback and keep test mode disabled during normal use.
- Provider HTTP integration awaits permission and a real contract. Timeout fallback is tested through mocks only; no production external-data behaviour was verified.
- No pen test, privacy/legal assessment, usability study or measured accessibility audit was performed.

Security tests are listed in TESTING.md; only the dependency-free core guard tests were executed. Report suspected issues privately to the deployment operator; a real reporting address must be chosen before public hosting.
