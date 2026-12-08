import assert from "node:assert/strict";
import { activityEnergy, foodNutrition, portion, sugarEnergy, teaspoons } from "../../backend/calculations";
import { aggregate } from "../../backend/calculations/statistics";
import { testAuthEnabled } from "../../backend/auth/test-mode";
import type { ActivityEntry, FoodEntry, Product } from "../../backend/models/types";
const product: Product = { id: "test", name: "Fictional test", unit: "g", sugarPer100: 10, energyPer100: 200, source: "Test fixture" };
const food = (overrides: Partial<FoodEntry> = {}): FoodEntry => ({ id: "f", product, date: "2026-11-23", quantity: 150, ...overrides });
const activity: ActivityEntry = { id: "a", date: "2026-11-23", activityCode: "01015", name: "Cycling", met: 4.3, minutes: 30, weightKg: 70, intensity: null };
const stats = (foods: FoodEntry[] = [], activities: ActivityEntry[] = []) => aggregate(foods, activities, "2026-11-23", "2026-11-29");
export const coreCases: [string, () => void][] = [
  ["scales sugars to mass portion", () => assert.equal(portion(10, 150, "g", "g"), 15)],
  ["scales volume without converting to mass", () => assert.equal(portion(9, 250, "ml", "ml"), 22.5)],
  ["zero label value remains known zero", () => assert.equal(portion(0, 100, "g", "g"), 0)],
  ["missing label value remains unknown", () => assert.equal(portion(null, 100, "g", "g"), null)],
  ["rejects mass to volume conversion", () => assert.throws(() => portion(10, 100, "g", "ml"), RangeError)],
  ...[0, -1, NaN, Infinity, 100001].map(value => [`rejects invalid quantity ${value}`, () => assert.throws(() => portion(1, value, "g", "g"), RangeError)] as [string, () => void]),
  ["missing nutrition still validates quantity", () => assert.throws(() => portion(null, 0, "g", "g"), RangeError)],
  ["rejects invalid nutrition", () => assert.throws(() => portion(-1, 100, "g", "g"), RangeError)],
  ["energy from sugars uses 4 kcal/g", () => assert.equal(sugarEnergy(12.5), 50)],
  ["unknown sugar energy stays unknown", () => assert.equal(sugarEnergy(null), null)],
  ["teaspoon convention is 4 g", () => assert.equal(teaspoons(10), 2.5)],
  ["unknown teaspoons stay unknown", () => assert.equal(teaspoons(null), null)],
  ["rejects nonfinite teaspoon input", () => assert.throws(() => teaspoons(Infinity), RangeError)],
  ["MET total expenditure includes resting component", () => assert.equal(activityEnergy(4, 60, 30), 120)],
  ["above-rest expenditure is distinguished", () => assert.equal(activityEnergy(4, 60, 30, true), 90)],
  ["unknown weight yields unknown energy", () => assert.equal(activityEnergy(4, null, 30), null)],
  ["MET validates duration without weight", () => assert.throws(() => activityEnergy(4, null, -1), RangeError)],
  ["MET rejects zero weight", () => assert.throws(() => activityEnergy(4, 0, 30), RangeError)],
  ["MET rejects nonfinite MET", () => assert.throws(() => activityEnergy(Infinity, 70, 30), RangeError)],
  ["food energy is distinct from sugar-derived energy", () => assert.deepEqual(foodNutrition(product, 150, "g"), { sugar: 15, sugarEnergy: 60, foodEnergy: 300, teaspoons: 3.75 })],
  ["empty days have unknown energy and zero recorded minutes", () => { const day = stats().daily[0]; assert.equal(day.sugar, null); assert.equal(day.foodEnergy, null); assert.equal(day.activityEnergy, null); assert.equal(day.activityMinutes, 0); }],
  ["known and missing foods preserve subtotal with missing count", () => { const day = stats([food(), food({ id: "unknown", product: { ...product, sugarPer100: null } })]).daily[0]; assert.equal(day.sugar, 15); assert.equal(day.missingSugar, 1); assert.equal(day.foodEnergy, 600); }],
  ["all unknown foods do not become zero", () => assert.equal(stats([food({ product: { ...product, sugarPer100: null } })]).daily[0].sugar, null)],
  ["days with known zero remain zero", () => assert.equal(stats([food({ product: { ...product, sugarPer100: 0 } })]).daily[0].sugar, 0)],
  ["weekly aggregation starts Monday", () => { const data = stats([food()]); assert.equal(data.weekly[0].date, "2026-11-23"); assert.equal(data.weekly[0].sugar, 15); assert.equal(data.daily.length, 7); }],
  ["partial weeks sum only included dates", () => { const data = aggregate([food()], [], "2026-11-24", "2026-12-01"); assert.equal(data.weekly.length, 2); assert.equal(data.weekly[0].sugar, null); }],
  ["activities accumulate minutes and estimates separately", () => { const day = stats([], [activity, { ...activity, id: "unknown", weightKg: null }]).daily[0]; assert.equal(day.activityMinutes, 60); assert.equal(day.missingActivityEnergy, 1); assert.equal(day.activityEnergy, 150.5); assert.equal(day.sugar, null); }],
  ["top sugar products rank by known contribution", () => { const data = stats([food(), food({ product: { ...product, id: "second", name: "Second", sugarPer100: 20 } })]); assert.equal(data.topProducts[0].name, "Second"); }],
  ["date ranges reject reverse order", () => assert.throws(() => aggregate([], [], "2026-11-29", "2026-11-01"), RangeError)],
  ["date ranges reject unbounded history", () => assert.throws(() => aggregate([], [], "2020-01-01", "2026-11-01"), RangeError)],
  ["date ranges reject malformed date", () => {
    for (const value of ["invalid", "2026-02-30", "2026-2-03"])
      assert.throws(() => aggregate([], [], value, "2026-11-01"), RangeError);
  }],
  ["test authentication is disabled in production regardless of flags", () => {
    const old = { ...process.env };
    try { Object.assign(process.env, { NODE_ENV: "production", E2E_AUTH: "true", E2E_SECRET: "x".repeat(40) }); assert.equal(testAuthEnabled(), false); }
    finally { process.env = old; }
  }],
  ["test authentication is disabled on Vercel", () => {
    const old = { ...process.env };
    try { Object.assign(process.env, { NODE_ENV: "development", VERCEL: "1", E2E_AUTH: "true", E2E_SECRET: "x".repeat(40) }); assert.equal(testAuthEnabled(), false); }
    finally { process.env = old; }
  }],
];
