import "dotenv/config";
import { createDatabase } from "../backend/database/client";
import { migrate } from "../backend/database/migrate";
async function main() {
  const db = await createDatabase();
  try { await migrate(db); console.log("Database migrations applied."); }
  finally { await db.close(); }
}
main().catch(() => { console.error("Migration failed. Verify database connectivity and migration state."); process.exitCode = 1; });
