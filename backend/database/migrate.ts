import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import type { Database } from "./client";
// Each file is a single atomic transaction. Run once at a time from a trusted migration host.
export async function migrate(db: Database, directory = path.resolve("backend/database/migrations")) {
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  for (const name of (await readdir(directory)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
    if ((await db.query("SELECT name FROM schema_migrations WHERE name=$1", [name])).rows.length) continue;
    const sql = await readFile(path.join(directory, name), "utf8");
    // No user input; SQL is checked-in migration source. One query keeps BEGIN/COMMIT on the same connection.
    const safeName = name.replaceAll("'", "''");
    await db.exec(`BEGIN; ${sql}\nINSERT INTO schema_migrations(name) VALUES ('${safeName}'); COMMIT;`);
  }
}
