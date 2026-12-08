import type { Product } from "../models/types";
import { productSchema } from "../validation/schemas";
import { localProducts } from "../fixtures/diary-products";
// The legacy diary fixture catalogue is intentionally separate from live price search.
export function normalizeProduct(input: unknown): Product { return productSchema.parse(input); }
export class LocalProductProvider {
  async search(query: string) {
    const q = query.trim().toLocaleLowerCase("fi");
    return localProducts.filter(p => p.name.toLocaleLowerCase("fi").includes(q)).map(p => normalizeProduct({ ...p }));
  }
  async get(id: string) { const product = localProducts.find(p => p.id === id); return product ? normalizeProduct({ ...product }) : null; }
}
export const localProvider = new LocalProductProvider();
export async function searchProducts(query: string) {
  return { products: await localProvider.search(query), mode: "local" as const,
    notice: "Fictional diary catalogue. Not live product nutrition." };
}
