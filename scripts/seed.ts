import "dotenv/config";
import { createDatabase } from "../backend/database/client";
import { DiaryRepository } from "../backend/repositories/diary";
import { localProducts } from "../backend/fixtures/diary-products";
import { activityTypes } from "../backend/integrations/activities";
export const demoUserId = "11111111-1111-4111-8111-111111111111";
export async function seed(db: Awaited<ReturnType<typeof createDatabase>>) {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) throw new Error("Development seed is disabled in production");
  const result = await db.query("INSERT INTO users(id,name,email) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING RETURNING id",
    [demoUserId, "Local test user", "test@example.invalid"]);
  if (!result.rows.length) return;
  const repository = new DiaryRepository(db, demoUserId);
  const today = new Date().toISOString().slice(0, 10);
  await repository.createFood(localProducts[0], 150, today);
  await repository.saveActivity({ activityCode: activityTypes[0].code, minutes: 30, date: today, weightKg: null, intensity: null }, activityTypes[0]);
}
async function main() {
  const db = await createDatabase();
  try { await seed(db); console.log("Development seed loaded. No Google account was created or linked."); }
  finally { await db.close(); }
}
main().catch(() => { console.error("Development seed failed."); process.exitCode = 1; });
