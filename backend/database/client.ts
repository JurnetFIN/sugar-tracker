import pg from "pg";
import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
export interface Database {
  query<T = Record<string, unknown>>(text: string, values?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}
// Shared across Next.js route bundles and development hot reloads within one Node process.
const globalDatabase = globalThis as typeof globalThis & { sugarTrackerDatabase?: Promise<Database> };
export async function createDatabase(): Promise<Database> {
  if (process.env.DATABASE_MODE === "pglite") {
    if (process.env.NODE_ENV === "production" || process.env.VERCEL) throw new Error("Embedded database is development-only");
    const { PGlite } = await import("@electric-sql/pglite");
    const db: PGlite = new PGlite(process.env.PGLITE_PATH || ".local/dev-db");
    return { query: (text, values) => db.query(text, values), exec: async sql => { await db.exec(sql); }, close: () => db.close() };
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const url = new URL(process.env.DATABASE_URL);
  if (["sslmode", "sslcert", "sslkey", "sslrootcert"].some(key => url.searchParams.has(key)))
    throw new Error("Use DATABASE_SSL and DATABASE_CA_CERT instead of SSL URL parameters");
  if (process.env.NODE_ENV === "production" && process.env.DATABASE_SSL !== "true")
    throw new Error("Verified TLS is required in production");
  const max = Number(process.env.DATABASE_POOL_MAX || 5);
  if (!Number.isInteger(max) || max < 2 || max > 20) throw new Error("DATABASE_POOL_MAX must be 2–20");
  if (process.env.DATABASE_CA_CERT && process.env.DATABASE_CA_FILE)
    throw new Error("Set only one of DATABASE_CA_CERT or DATABASE_CA_FILE");
  const certificate = process.env.DATABASE_CA_FILE
    ? readFileSync(process.env.DATABASE_CA_FILE, "utf8")
    : process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL, max, idleTimeoutMillis: 5000, connectionTimeoutMillis: 5000,
    statement_timeout: 10000,
    ssl: process.env.DATABASE_SSL === "true"
      ? { rejectUnauthorized: true, ...(certificate ? { ca: certificate } : {}) }
      : false,
  });
  pool.on("error", () => { console.error("Idle database connection failed"); });
  if (process.env.VERCEL) {
    const { attachDatabasePool } = await import("@vercel/functions");
    attachDatabasePool(pool);
  }
  return {
    query<T>(text: string, values?: unknown[]) { return pool.query<T & pg.QueryResultRow>(text, values); },
    exec: async sql => { await pool.query(sql); },
    close: () => pool.end(),
  };
}
export function database() {
  return globalDatabase.sugarTrackerDatabase ??= createDatabase().catch(error => {
    delete globalDatabase.sugarTrackerDatabase;
    throw error;
  });
}
