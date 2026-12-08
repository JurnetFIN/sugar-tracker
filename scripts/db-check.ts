import "dotenv/config";
import { createDatabase, type Database } from "../backend/database/client";

async function main() {
  let db: Database | undefined;
  try {
    db = await createDatabase();
    await db.query("SELECT 1 AS connected");
    console.log("Database connectivity check passed.");
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "CONNECTION_FAILURE";
    console.error(`Database connectivity check failed (${/^[A-Z0-9_]+$/.test(code) ? code : "CONNECTION_FAILURE"}).`);
    console.error("Check DNS/network access, the service CA certificate and the private environment configuration.");
    process.exitCode = 1;
  } finally {
    await db?.close();
  }
}
void main();
