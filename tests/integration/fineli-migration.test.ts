import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../../backend/database/migrate";
import { DiaryRepository } from "../../backend/repositories/diary";
import type { Database } from "../../backend/database/client";
it("adds provenance columns without changing existing diary nutrition", async () => {
  const pg = new PGlite();
  const db: Database = { query: (text, values) => pg.query(text, values), exec: async sql => { await pg.exec(sql); }, close: () => pg.close() };
  try {
    await db.exec(await readFile("backend/database/migrations/001_initial.sql", "utf8"));
    await db.exec("CREATE TABLE schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()); INSERT INTO schema_migrations(name) VALUES ('001_initial.sql');");
    const user = "11111111-1111-4111-8111-111111111111";
    await db.query("INSERT INTO users(id) VALUES ($1)", [user]);
    await db.query(`INSERT INTO food_entries(id,user_id,consumed_on,quantity,product_id,product_name,unit,sugar_per_100,energy_per_100,source)
      VALUES ('22222222-2222-4222-8222-222222222222',$1,'2026-12-01',150,'demo-yogurt','Saved historical name','g',11,95,'Fictional local example')`, [user]);
    await migrate(db); await migrate(db);
    const entries = await new DiaryRepository(db, user).foods("2026-12-01", "2026-12-01");
    expect(entries[0]).toMatchObject({ quantity: 150, product: { id: "demo-yogurt", name: "Saved historical name", sugarPer100: 11, energyPer100: 95 } });
    expect(entries[0].product.fetchedAt).toBeNull(); expect(entries[0].product.names).toBeUndefined();
  } finally { await db.close(); }
});
