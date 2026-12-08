import type { Product, Unit } from "../models/types";
function bounded(value: number, min: number, max: number, name: string): number {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(`Invalid ${name}`);
  return value;
}
function result(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError("Calculation overflow");
  return value;
}
export function portion(per100: number | null, quantity: number, sourceUnit: Unit, quantityUnit: Unit): number | null {
  bounded(quantity, Number.MIN_VALUE, 100000, "quantity");
  if (!["g", "ml"].includes(sourceUnit) || sourceUnit !== quantityUnit) throw new RangeError("Incompatible units");
  if (per100 === null) return null;
  bounded(per100, 0, 10000, "nutrition value");
  return result(per100 * quantity / 100);
}
export function sugarEnergy(sugar: number | null): number | null {
  return sugar === null ? null : result(bounded(sugar, 0, 1e9, "sugar") * 4);
}
export function teaspoons(sugar: number | null): number | null {
  return sugar === null ? null : bounded(sugar, 0, 1e9, "sugar") / 4;
}
export function activityEnergy(met: number, weightKg: number | null, minutes: number, aboveRest = false): number | null {
  bounded(met, 1, 30, "MET"); bounded(minutes, Number.MIN_VALUE, 1440, "duration");
  if (weightKg === null) return null;
  bounded(weightKg, 10, 500, "weight");
  return result((met - (aboveRest ? 1 : 0)) * weightKg * minutes / 60);
}
export function foodNutrition(product: Product, quantity: number, unit: Unit) {
  const sugar = portion(product.sugarPer100, quantity, product.unit, unit);
  return { sugar, sugarEnergy: sugarEnergy(sugar), foodEnergy: portion(product.energyPer100, quantity, product.unit, unit),
    teaspoons: teaspoons(sugar) };
}
