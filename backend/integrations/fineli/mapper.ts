import type { Product } from "../../models/types";
import { fineliConfig } from "./config";
import type { FineliFood } from "./types";
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const nutrient = (value: unknown, maximum: number): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= maximum ? value : null;

export function mapFineliFood(value: unknown, fetchedAt: string): Product | null {
  const raw = object(value) as FineliFood;
  const id = typeof raw.id === "number" && Number.isSafeInteger(raw.id) && raw.id > 0 ? String(raw.id) : null;
  const names = object(raw.name), fi = text(names.fi), en = text(names.en);
  if (!id || !(fi || en)) return null;
  // Fineli composition is per 100 g; reject an explicit incompatible requested basis.
  if ((raw.unit !== undefined && raw.unit !== "G") || (raw.amount !== undefined && raw.amount !== 100)) return null;
  const kj = nutrient(raw.energy, 41840);
  return {
    id: `fineli:${id}`, name: fi || en!, names: { fi, en }, unit: "g",
    sugarPer100: nutrient(raw.sugar, 100),
    // THL's data-file instructions specify kJ / 4.184. Do not index data[] or label kJ as kcal.
    energyPer100: kj === null ? null : kj / 4.184,
    source: fineliConfig.source, sourceUrl: `${fineliConfig.baseUrl}foods/${id}`, fetchedAt,
  };
}

export function validFineliComponents(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  const units = new Map(value.map(item => {
    const component = object(item);
    return [component.code, object(component.unitOfMeasurement).code];
  }));
  return units.get("SUGAR") === "G" && units.get("ENERC") === "KJ";
}
