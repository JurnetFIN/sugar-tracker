import { describe, expect, it } from "vitest";
import { activitySchema, dateSchema, foodCreateSchema, preferencesSchema } from "../../backend/validation/schemas";
import { normalizeProduct } from "../../backend/integrations/products";
describe("Server-side input validation", () => {
  it.each(["2026-02-29", "2026-02-30", "bad", "2026-13-01", "1800-01-01"])("rejects invalid date %s", value => expect(dateSchema.safeParse(value).success).toBe(false));
  it("accepts a leap day", () => expect(dateSchema.parse("2024-02-29")).toBe("2024-02-29"));
  it("rejects user-supplied ownership", () => expect(foodCreateSchema.safeParse({ productId: "demo-oats", quantity: 100, unit: "g", date: "2026-11-29", userId: "other" }).success).toBe(false));
  it("rejects string quantities", () => expect(foodCreateSchema.safeParse({ productId: "demo-oats", quantity: "100", unit: "g", date: "2026-11-29" }).success).toBe(false));
  it("supports omitted weight through null", () => expect(preferencesSchema.parse({ weightKg: null }).weightKg).toBeNull());
  it("rejects infinite weight", () => expect(preferencesSchema.safeParse({ weightKg: Infinity }).success).toBe(false));
  it("rejects activity duration beyond a day", () => expect(activitySchema.safeParse({ activityCode: "01015", minutes: 1441, date: "2026-11-29", weightKg: null, intensity: null }).success).toBe(false));
  it("rejects missing required nutrition fields instead of inventing zero", () => expect(() => normalizeProduct({ id: "bad", name: "Bad", unit: "g", source: "test" })).toThrow());
  it("accepts explicit unknown nutrition", () => expect(normalizeProduct({ id: "unknown", name: "Unknown", unit: "ml", source: "test", sugarPer100: null, energyPer100: null }).sugarPer100).toBeNull());
  it("rejects impossible mass-based sugar", () => expect(() => normalizeProduct({ id: "bad", name: "Bad", unit: "g", source: "test", sugarPer100: 101, energyPer100: 30 })).toThrow());
});
