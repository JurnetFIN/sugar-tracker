import { randomUUID } from "node:crypto";
import type { Database } from "../database/client";
import type { ActivityEntry, FoodEntry, Preferences, Product } from "../models/types";
import type { ActivityInput, FoodUpdate } from "../validation/schemas";
type FoodRow = { id: string; date: string; quantity: number; product_id: string; product_name: string;
  unit: "g" | "ml"; sugar_per_100: number | null; energy_per_100: number | null; source: string;
  product_names: Product["names"] | null; source_url: string | null; source_fetched_at: Date | string | null };
type ActivityRow = { id: string; date: string; activity_code: string; activity_name: string; met: number;
  minutes: number; weight_kg: number | null; intensity: string | null };
const foodColumns = "id, consumed_on::text as date, quantity, product_id, product_name, unit, sugar_per_100, energy_per_100, source, product_names, source_url, source_fetched_at";
const activityColumns = "id, performed_on::text as date, activity_code, activity_name, met, minutes, weight_kg, intensity";
function food(row: FoodRow): FoodEntry {
  return { id: row.id, date: row.date, quantity: row.quantity, product: { id: row.product_id, name: row.product_name,
    unit: row.unit, sugarPer100: row.sugar_per_100, energyPer100: row.energy_per_100, source: row.source,
    ...(row.product_names ? { names: row.product_names } : {}), sourceUrl: row.source_url,
    fetchedAt: row.source_fetched_at ? new Date(row.source_fetched_at).toISOString() : null } };
}
function activity(row: ActivityRow): ActivityEntry {
  return { id: row.id, date: row.date, activityCode: row.activity_code, name: row.activity_name,
    met: row.met, minutes: row.minutes, weightKg: row.weight_kg, intensity: row.intensity };
}
export class DiaryRepository {
  constructor(private readonly db: Database, private readonly userId: string) {}
  async foods(from: string, to: string) {
    const { rows } = await this.db.query<FoodRow>(`SELECT ${foodColumns} FROM food_entries
      WHERE user_id=$1 AND consumed_on BETWEEN $2 AND $3 ORDER BY consumed_on DESC, snapshot_at DESC, id`, [this.userId, from, to]);
    return rows.map(food);
  }
  async createFood(product: Product, quantity: number, date: string) {
    const { rows } = await this.db.query<FoodRow>(`INSERT INTO food_entries
      (id,user_id,consumed_on,quantity,product_id,product_name,unit,sugar_per_100,energy_per_100,source,product_names,source_url,source_fetched_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING ${foodColumns}`,
    [randomUUID(), this.userId, date, quantity, product.id, product.name, product.unit, product.sugarPer100, product.energyPer100, product.source,
      product.names ? JSON.stringify(product.names) : null, product.sourceUrl || null, product.fetchedAt || null]);
    return food(rows[0]);
  }
  async updateFood(id: string, input: FoodUpdate) {
    const { rows } = await this.db.query<FoodRow>(`UPDATE food_entries SET quantity=$1,consumed_on=$2
      WHERE id=$3 AND user_id=$4 RETURNING ${foodColumns}`, [input.quantity, input.date, id, this.userId]);
    return rows[0] ? food(rows[0]) : null;
  }
  async deleteFood(id: string) {
    return (await this.db.query("DELETE FROM food_entries WHERE id=$1 AND user_id=$2 RETURNING id", [id, this.userId])).rows.length > 0;
  }
  async activities(from: string, to: string) {
    const { rows } = await this.db.query<ActivityRow>(`SELECT ${activityColumns} FROM activity_entries
      WHERE user_id=$1 AND performed_on BETWEEN $2 AND $3 ORDER BY performed_on DESC, created_at DESC, id`, [this.userId, from, to]);
    return rows.map(activity);
  }
  async saveActivity(input: ActivityInput, definition: { name: string; met: number; source: string }, id?: string) {
    // An edit retains the original MET snapshot unless the selected activity type changes.
    const { rows } = id
      ? await this.db.query<ActivityRow>(`UPDATE activity_entries SET performed_on=$1,
        activity_name=CASE WHEN activity_code=$2 THEN activity_name ELSE $3 END,
        met=CASE WHEN activity_code=$2 THEN met ELSE $4 END,
        met_source=CASE WHEN activity_code=$2 THEN met_source ELSE $5 END,
        activity_code=$2,minutes=$6,weight_kg=$7,intensity=$8 WHERE id=$9 AND user_id=$10 RETURNING ${activityColumns}`,
        [input.date, input.activityCode, definition.name, definition.met, definition.source, input.minutes, input.weightKg, input.intensity, id, this.userId])
      : await this.db.query<ActivityRow>(`INSERT INTO activity_entries
        (id,user_id,performed_on,activity_code,activity_name,met,met_source,minutes,weight_kg,intensity)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${activityColumns}`,
        [randomUUID(), this.userId, input.date, input.activityCode, definition.name, definition.met, definition.source, input.minutes, input.weightKg, input.intensity]);
    return rows[0] ? activity(rows[0]) : null;
  }
  async deleteActivity(id: string) {
    return (await this.db.query("DELETE FROM activity_entries WHERE id=$1 AND user_id=$2 RETURNING id", [id, this.userId])).rows.length > 0;
  }
  async preferences(): Promise<Preferences> {
    const { rows } = await this.db.query<{ weight_kg: number | null }>("SELECT weight_kg FROM preferences WHERE user_id=$1", [this.userId]);
    return { weightKg: rows[0]?.weight_kg ?? null };
  }
  async savePreferences(input: Preferences) {
    await this.db.query(`INSERT INTO preferences(user_id,weight_kg) VALUES($1,$2)
      ON CONFLICT(user_id) DO UPDATE SET weight_kg=EXCLUDED.weight_kg`, [this.userId, input.weightKg]);
    return input;
  }
  async deleteAccount() { await this.db.query("DELETE FROM users WHERE id=$1", [this.userId]); }
}
