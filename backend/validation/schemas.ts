import { z } from "zod";
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").refine(value => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Enter a valid calendar date").refine(value => value >= "1900-01-01" && value <= "2100-12-31", "Date must be in 1900–2100");
export const unitSchema = z.enum(["g", "ml"]);
const quantitySchema = z.number().finite().positive().max(100000);
export const weightSchema = z.number().finite().min(10).max(500).nullable();
export const foodCreateSchema = z.object({
  productId: z.string().min(1).max(100), quantity: quantitySchema, unit: unitSchema, date: dateSchema,
}).strict();
export const foodUpdateSchema = z.object({ quantity: quantitySchema, date: dateSchema }).strict();
export const activitySchema = z.object({
  activityCode: z.string().min(1).max(20), minutes: z.number().finite().positive().max(1440),
  date: dateSchema, weightKg: weightSchema,
  intensity: z.enum(["light", "moderate", "vigorous"]).nullable(),
}).strict();
export const preferencesSchema = z.object({ weightKg: weightSchema }).strict();
export const deleteAccountSchema = z.object({ confirmation: z.literal("DELETE") }).strict();
export const idSchema = z.uuid();
export const productSchema = z.object({
  id: z.string().min(1).max(100), name: z.string().min(1).max(500), unit: unitSchema,
  sugarPer100: z.number().finite().min(0).max(1000).nullable(),
  energyPer100: z.number().finite().min(0).max(10000).nullable(), source: z.string().min(1).max(200),
  names: z.object({ fi: z.string().max(500).nullable(), en: z.string().max(500).nullable() }).optional(),
  sourceUrl: z.url().nullable().optional(), fetchedAt: z.iso.datetime().nullable().optional(),
}).strict().refine(p => p.unit !== "g" || p.sugarPer100 === null || p.sugarPer100 <= 100,
  "Sugar cannot exceed 100 g per 100 g");
export type FoodCreate = z.infer<typeof foodCreateSchema>;
export type FoodUpdate = z.infer<typeof foodUpdateSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
