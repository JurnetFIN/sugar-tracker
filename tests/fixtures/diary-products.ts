import type { Product } from "../../backend/models/types";
// Fictional teaching examples, never nutritional claims about actual products.
export const localProducts: Product[] = [
  { id: "demo-yogurt", name: "Example berry yogurt / marjajogurtti", unit: "g", sugarPer100: 11, energyPer100: 95, source: "Fictional local example" },
  { id: "demo-oats", name: "Example oat flakes / kaurahiutale", unit: "g", sugarPer100: 1, energyPer100: 370, source: "Fictional local example" },
  { id: "demo-drink", name: "Example berry drink / marjajuoma", unit: "ml", sugarPer100: 9, energyPer100: 40, source: "Fictional local example" },
  { id: "demo-milk", name: "Example oat drink / kaurajuoma", unit: "ml", sugarPer100: 4, energyPer100: 48, source: "Fictional local example" },
  { id: "demo-bread", name: "Example rye bread / ruisleipä", unit: "g", sugarPer100: 2, energyPer100: 240, source: "Fictional local example" },
  { id: "demo-unknown", name: "Example incomplete label / puuttuva tieto", unit: "g", sugarPer100: null, energyPer100: null, source: "Fictional local example" },
];
