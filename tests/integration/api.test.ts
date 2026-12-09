import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import type { Database } from "../../backend/database/client";
import { migrate } from "../../backend/database/migrate";
import { handleApi } from "../../backend/services/api";
import { createAdapter } from "../../backend/auth/adapter";
import { localProducts } from "../fixtures/diary-products";
import { fixtureProvider } from "../fixtures/product-provider";
import { datasetProvider } from "../../backend/integrations/fineli/dataset";
import { DiaryRepository } from "../../backend/repositories/diary";
const owner = "11111111-1111-4111-8111-111111111111", other = "22222222-2222-4222-8222-222222222222";
let db: Database;
const date = "2026-11-29";
async function call(path: string, method = "GET", body?: unknown, userId: string | null = owner, origin = "http://localhost:3000") {
  return handleApi(new Request(`http://localhost:3000/api/${path}`, { method,
    headers: { Origin: origin, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }),
  { userId, database: async () => db, products: fixtureProvider });
}
const foodBody = { productId: "demo-yogurt", quantity: 150, unit: "g", date };
const activityBody = { activityCode: "01015", minutes: 30, date, weightKg: 70, intensity: null };
describe("PostgreSQL-backed API operations", () => {
  beforeAll(async () => {
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    const pg = new PGlite();
    db = { query: (text, values) => pg.query(text, values), exec: async sql => { await pg.exec(sql); }, close: () => pg.close() };
    await migrate(db); await migrate(db);
  });
  beforeEach(async () => {
    await db.query("DELETE FROM users");
    await db.query("INSERT INTO users(id,email) VALUES ($1,$2),($3,$4)", [owner, "one@example.invalid", other, "two@example.invalid"]);
  });
  afterAll(async () => { await db.close(); vi.unstubAllEnvs(); });
  it("rejects unauthenticated operations before opening the database", async () => {
    const database = vi.fn();
    const result = await handleApi(new Request("http://localhost:3000/api/foods"), { userId: null, database });
    expect(result.status).toBe(401); expect(database).not.toHaveBeenCalled();
  });
  it("rejects cross-origin writes", async () => expect((await call("foods", "POST", foodBody, owner, "https://evil.example")).status).toBe(403));
  it("creates, retrieves, edits and deletes a food snapshot", async () => {
    const created = await call("foods", "POST", foodBody); expect(created.status).toBe(201);
    const { data } = await created.json(); expect(data.product.sugarPer100).toBe(11);
    const list = await (await call(`foods?from=${date}&to=${date}`)).json(); expect(list.data).toHaveLength(1);
    const updated = await (await call(`foods/${data.id}`, "PATCH", { quantity: 200, date })).json(); expect(updated.data.quantity).toBe(200);
    expect((await call(`foods/${data.id}`, "DELETE")).status).toBe(200);
    expect((await (await call(`foods?from=${date}&to=${date}`)).json()).data).toHaveLength(0);
  });
  it("never trusts user identifiers supplied in request bodies", async () => expect((await call("foods", "POST", { ...foodBody, userId: other })).status).toBe(400));
  it("isolates reads between users", async () => {
    await call("foods", "POST", foodBody);
    expect((await (await call(`foods?from=${date}&to=${date}`, "GET", undefined, other)).json()).data).toHaveLength(0);
  });
  it("prevents updating or deleting another user's food", async () => {
    const { data } = await (await call("foods", "POST", foodBody)).json();
    expect((await call(`foods/${data.id}`, "PATCH", { quantity: 500, date }, other)).status).toBe(404);
    expect((await call(`foods/${data.id}`, "DELETE", undefined, other)).status).toBe(404);
  });
  it("rejects incompatible quantity units", async () => expect((await call("foods", "POST", { ...foodBody, unit: "ml" })).status).toBe(400));
  it("persists null nutritional values", async () => {
    const { data } = await (await call("foods", "POST", { ...foodBody, productId: "demo-unknown" })).json();
    expect(data.product.sugarPer100).toBeNull(); expect(data.product.energyPer100).toBeNull();
  });
  it("retains nutrition when catalogue objects change", async () => {
    const old = localProducts[0].sugarPer100;
    try {
      await call("foods", "POST", foodBody); localProducts[0].sugarPer100 = 99;
      const { data } = await (await call(`foods?from=${date}&to=${date}`)).json(); expect(data[0].product.sugarPer100).toBe(old);
    } finally { localProducts[0].sugarPer100 = old; }
  });
  it("creates a real Fineli snapshot with bilingual names, release and retrieval date", async () => {
    const response = await handleApi(new Request("http://localhost:3000/api/foods", {
      method: "POST", headers: { Origin: "http://localhost:3000", "Content-Type": "application/json" },
      body: JSON.stringify({ ...foodBody, productId: "fineli:11060" }),
    }), { userId: owner, database: async () => db, products: datasetProvider });
    expect(response.status).toBe(201);
    const { data } = await response.json();
    expect(data.product.sugarPer100).toBe(8.21); expect(data.product.unit).toBe("g");
    expect(data.product.names.en).toContain("APPLE"); expect(data.product.source).toContain("Release 20.0");
    expect(data.product.sourceUrl).toContain("fineli.fi"); expect(data.product.fetchedAt).toMatch(/^2026-/);
    expect((await (await call(`statistics?from=${date}&to=${date}`)).json()).data.topProducts[0].names.en).toContain("APPLE");
    const changed = await (await call(`foods/${data.id}`, "PATCH", { quantity: 200, date })).json();
    expect(changed.data.product).toEqual(data.product); expect(changed.data.quantity).toBe(200);
  });
  it("creates, edits and deletes activities", async () => {
    const result = await call("activities", "POST", activityBody); expect(result.status).toBe(201);
    const { data } = await result.json(); expect(data.met).toBe(4.3);
    const edited = await (await call(`activities/${data.id}`, "PATCH", { ...activityBody, minutes: 45 })).json(); expect(edited.data.minutes).toBe(45);
    expect((await call(`activities/${data.id}`, "DELETE")).status).toBe(200);
  });
  it("isolates activity reads and writes", async () => {
    const { data } = await (await call("activities", "POST", activityBody)).json();
    expect((await (await call(`activities?from=${date}&to=${date}`, "GET", undefined, other)).json()).data).toHaveLength(0);
    expect((await call(`activities/${data.id}`, "PATCH", activityBody, other)).status).toBe(404);
    expect((await call(`activities/${data.id}`, "DELETE", undefined, other)).status).toBe(404);
  });
  it("saves minutes when weight is missing", async () => {
    const { data } = await (await call("activities", "POST", { ...activityBody, weightKg: null })).json(); expect(data.weightKg).toBeNull();
    const stats = await (await call(`statistics?from=${date}&to=${date}`)).json(); expect(stats.data.daily[0].activityEnergy).toBeNull(); expect(stats.data.daily[0].activityMinutes).toBe(30);
  });
  it("preserves historical weight when preferences change", async () => {
    await call("activities", "POST", activityBody); await call("preferences", "PATCH", { weightKg: 90 });
    const { data } = await (await call(`activities?from=${date}&to=${date}`)).json(); expect(data[0].weightKg).toBe(70);
  });
  it("supports settings update and removal", async () => {
    await call("preferences", "PATCH", { weightKg: 70 });
    expect((await (await call("preferences")).json()).data.weightKg).toBe(70);
    await call("preferences", "PATCH", { weightKg: null }); expect((await (await call("preferences")).json()).data.weightKg).toBeNull();
  });
  it("rejects deletion without explicit confirmation", async () => expect((await call("account", "DELETE", { confirmation: "no" })).status).toBe(400));
  it("deletes associated data and retains another user's data", async () => {
    await call("foods", "POST", foodBody); await call("activities", "POST", activityBody); await call("preferences", "PATCH", { weightKg: 70 });
    await call("foods", "POST", foodBody, other);
    await db.query("INSERT INTO accounts(user_id,type,provider,provider_account_id) VALUES($1,'oauth','google','fixture-subject')", [owner]);
    await db.query("INSERT INTO sessions(session_token,user_id,expires) VALUES('fixture-session',$1,now()+interval '1 day')", [owner]);
    expect((await call("account", "DELETE", { confirmation: "DELETE" })).status).toBe(200);
    for (const table of ["food_entries", "activity_entries", "preferences", "accounts", "sessions"])
      expect((await db.query(`SELECT * FROM ${table} WHERE user_id=$1`, [owner])).rows).toHaveLength(0);
    expect((await db.query("SELECT * FROM users WHERE id=$1", [owner])).rows).toHaveLength(0);
    expect((await new DiaryRepository(db, other).foods(date, date))).toHaveLength(1);
  });
  it("enforces database constraints independently of validation", async () => {
    await expect(db.query(`INSERT INTO food_entries(id,user_id,consumed_on,quantity,product_id,product_name,unit,source)
      VALUES($1,$2,$3,-1,'bad','bad','g','fixture')`, [randomUUID(), owner, date])).rejects.toThrow();
  });
  it("rejects oversized request bodies", async () => expect((await call("preferences", "PATCH", { padding: "x".repeat(17000) })).status).toBe(413));
  it("returns consistent JSON for invalid dates", async () => { const response = await call("foods?from=2026-02-30"); expect(response.status).toBe(400); expect((await response.json()).error.code).toBe("VALIDATION"); });
  it("adapter persists accounts and revocable database sessions", async () => {
    const adapter = createAdapter(async () => db);
    await adapter.linkAccount!({ userId: owner, type: "oauth", provider: "google", providerAccountId: "google-sub" });
    expect((await adapter.getUserByAccount!({ provider: "google", providerAccountId: "google-sub" }))?.id).toBe(owner);
    await adapter.createSession!({ userId: owner, sessionToken: "adapter-token", expires: new Date(Date.now() + 60000) });
    expect((await adapter.getSessionAndUser!("adapter-token"))?.user.id).toBe(owner);
    await adapter.deleteSession!("adapter-token"); expect(await adapter.getSessionAndUser!("adapter-token")).toBeNull();
  });
  it("adapter rejects expired sessions", async () => {
    const adapter = createAdapter(async () => db);
    await adapter.createSession!({ userId: owner, sessionToken: "expired", expires: new Date(0) });
    expect(await adapter.getSessionAndUser!("expired")).toBeNull();
  });
});
