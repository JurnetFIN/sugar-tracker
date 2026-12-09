import type { ActivityEntry, DayStats, FoodEntry, Product } from "../models/types";
import { activityEnergy, foodNutrition } from ".";
// Null means there is no known value. A known subtotal plus a missing count is deliberately retained.
function add(current: number | null, value: number | null): number | null {
  return value === null ? current : (current ?? 0) + value;
}
export function aggregate(foods: FoodEntry[], activities: ActivityEntry[], from: string, to: string) {
  const days = new Map<string, DayStats>();
  const start = new Date(`${from}T00:00:00Z`), end = new Date(`${to}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)
    || !Number.isFinite(+start) || !Number.isFinite(+end)
    || start.toISOString().slice(0, 10) !== from || end.toISOString().slice(0, 10) !== to
    || from < "1900-01-01" || to > "2100-12-31" || start > end || (+end - +start) / 86400000 > 366)
    throw new RangeError("Invalid statistics range (maximum 367 days)");
  for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    const key = date.toISOString().slice(0, 10);
    days.set(key, { date: key, sugar: null, foodEnergy: null, activityEnergy: null, activityMinutes: 0,
      foodCount: 0, activityCount: 0, missingSugar: 0, missingFoodEnergy: 0, missingActivityEnergy: 0 });
  }
  const products = new Map<string, { name: string; names?: Product["names"]; sugar: number | null; missing: number }>();
  for (const entry of foods) {
    const day = days.get(entry.date); if (!day) continue;
    const nutrition = foodNutrition(entry.product, entry.quantity, entry.product.unit);
    day.foodCount++; day.sugar = add(day.sugar, nutrition.sugar); day.foodEnergy = add(day.foodEnergy, nutrition.foodEnergy);
    if (nutrition.sugar === null) day.missingSugar++;
    if (nutrition.foodEnergy === null) day.missingFoodEnergy++;
    const key = `${entry.product.source}:${entry.product.id}`;
    const p = products.get(key) ?? { name: entry.product.name, ...(entry.product.names ? { names: entry.product.names } : {}), sugar: null, missing: 0 };
    p.sugar = add(p.sugar, nutrition.sugar); if (nutrition.sugar === null) p.missing++;
    products.set(key, p);
  }
  for (const entry of activities) {
    const day = days.get(entry.date); if (!day) continue;
    const energy = activityEnergy(entry.met, entry.weightKg, entry.minutes);
    day.activityCount++; day.activityMinutes += entry.minutes; day.activityEnergy = add(day.activityEnergy, energy);
    if (energy === null) day.missingActivityEnergy++;
  }
  const daily = [...days.values()];
  const weekly = new Map<string, DayStats>();
  for (const day of daily) {
    const date = new Date(`${day.date}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const key = date.toISOString().slice(0, 10);
    const week = weekly.get(key);
    if (!week) weekly.set(key, { ...day, date: key });
    else {
      week.sugar = add(week.sugar, day.sugar); week.foodEnergy = add(week.foodEnergy, day.foodEnergy);
      week.activityEnergy = add(week.activityEnergy, day.activityEnergy);
      week.activityMinutes += day.activityMinutes; week.foodCount += day.foodCount; week.activityCount += day.activityCount;
      week.missingSugar += day.missingSugar; week.missingFoodEnergy += day.missingFoodEnergy;
      week.missingActivityEnergy += day.missingActivityEnergy;
    }
  }
  return { daily, weekly: [...weekly.values()], topProducts: [...products.values()].sort((a, b) => (b.sugar ?? -1) - (a.sugar ?? -1)) };
}
