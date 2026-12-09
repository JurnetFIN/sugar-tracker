export type Unit = "g" | "ml";
export interface Product {
  id: string;
  name: string;
  unit: Unit;
  sugarPer100: number | null;
  energyPer100: number | null;
  source: string;
  names?: { fi: string | null; en: string | null };
  sourceUrl?: string | null;
  fetchedAt?: string | null;
}
export interface FoodEntry {
  id: string; date: string; quantity: number; product: Product;
}
export interface ActivityEntry {
  id: string; date: string; activityCode: string; name: string; met: number;
  minutes: number; weightKg: number | null; intensity: string | null;
}
export interface Preferences { weightKg: number | null }
export interface DayStats {
  date: string; sugar: number | null; foodEnergy: number | null; activityEnergy: number | null;
  activityMinutes: number; foodCount: number; activityCount: number;
  missingSugar: number; missingFoodEnergy: number; missingActivityEnergy: number;
}
