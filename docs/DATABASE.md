# Database

PostgreSQL 15+; optional Docker image PostgreSQL 17. Schema: `backend/database/migrations/001_initial.sql`. Runtime driver: `pg`. Dates use `date`, metadata/session expiry uses `timestamptz`, numeric values use constrained `double precision` and are rounded only for display.

```mermaid
erDiagram
  direction TB
  users ||--o{ accounts : links
  users ||--o{ sessions : opens
  users ||--o| preferences : configures
  users ||--o{ food_entries : records
  users ||--o{ activity_entries : records
```

| Table | Key fields | Constraints and retention |
| --- | --- | --- |
| `users` | UUID id, name, unique email, email verification timestamp, image URL, creation timestamp | Google profile metadata; synthetic fixtures use `.invalid`; deleted by account workflow |
| `accounts` | user FK, type, provider, provider account ID | Compound provider/subject primary key; cascade deletion; no OAuth tokens retained |
| `sessions` | session token PK, user FK, expiry | User and expiry indexes; cascade deletion; expired tokens are never authenticated |
| `preferences` | user FK/PK, nullable weight | One preference row per user; weight 10–500 kg; cascade deletion |
| `food_entries` | UUID id, user FK, date, quantity, product ID/name, unit, sugar/energy per 100, source, snapshot timestamp | Quantity >0 and ≤100000; `g` or `ml`; nullable sugars/energy; mass-based sugar ≤100 g/100 g; user/date index; cascade deletion |
| `activity_entries` | UUID id, user FK, date, code/name, MET, source, minutes, optional weight/intensity, creation timestamp | MET 1–30; minutes >0 and ≤1440; intensity enum check; user/date index; cascade deletion |
| `schema_migrations` | filename PK, applied timestamp | Created by runner; records immutable applied migration names |

The application validates calendar dates between 1900 and 2100; the database repeats the range constraint. Null nutrition does not mean zero. Both nutrition columns describe the same stored unit basis. No conversion between g and ml is attempted. Broad finite bounds prevent extreme numerical inputs; they are engineering limits, not clinical categories.

Snapshots intentionally duplicate external facts to preserve historical calculation reproducibility. Food snapshot fields cannot be modified through update APIs. Product IDs have no FK to the fallback dataset: historical data survives catalogue removal. Activity weights remain attached to each entry when preferences change. No derived totals are stored, avoiding drift between raw inputs and calculations.

## Migration and seed workflow

```sh
npm run db:migrate
npm run db:seed
```

Run from the repository root. Each unapplied SQL file is submitted as one transaction and marked applied only on success. The runner supports re-execution, not concurrent migration processes; serialize releases. Do not edit an applied migration. Create a new numbered SQL file for changes. There are no automatic down migrations; back up and restore or write a reviewed forward fix. Do not run migrations during request handling.

The development seed is idempotent at user creation and refuses production/Vercel. Its records are explicitly fictional and isolated from Google accounts. Stop a PGlite dev server before using migration/seed scripts against its data directory; only one process can open it.

## Connections and operational boundaries

One lazily constructed pool per warm Node process, shared through `globalThis` across Next.js route bundles and development hot reloads. Max 5 connections by default (2–20 configurable), five-second acquisition timeout, five-second idle timeout and ten-second statement timeout. Vercel uses `attachDatabasePool` for function lifecycle cleanup. Instance pools multiply under autoscaling; a small per-instance pool is not a global connection cap. Use a server-managed PgBouncer endpoint where appropriate and leave capacity for migrations/backups. Parameterized queries have no named prepared statements.

Production requires verified TLS and a non-embedded database. Separate runtime and migration roles are described in DEPLOYMENT.md. User isolation is enforced by server session identity and SQL `user_id` predicates, not database row-level security. A compromised runtime database credential can access all app rows; protect and rotate it accordingly.

Account deletion executes one parent `DELETE`; database cascades remove all app-owned dependent rows atomically. Backup retention and infrastructure logs are outside that operation. Expired sessions can be cleaned periodically by a trusted operator with `DELETE FROM sessions WHERE expires < now();`.

Authoritative driver references: [parameterized queries](https://node-postgres.com/features/queries), [TLS configuration](https://node-postgres.com/features/ssl), [pool sizing](https://node-postgres.com/guides/pool-sizing). Actual external PostgreSQL connectivity remains unverified.
