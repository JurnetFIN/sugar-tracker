import type { ProductProvider } from "../../backend/integrations/fineli/service";
import { localProducts } from "./diary-products";
export const fixtureProvider: ProductProvider = {
  async search(query) { return { products: localProducts.filter(p => p.name.toLowerCase().includes(query.toLowerCase())), truncated: false }; },
  async get(id) { return localProducts.find(p => p.id === id) || null; },
};
