import stored from "../../../data/fineli/foods.json";
import type { Product } from "../../models/types";
import { fineliConfig } from "./config";
import { mapFineliFood } from "./mapper";
import { FineliError, type ProductProvider } from "./service";
const products = stored.foods.map(raw => {
  const product = mapFineliFood(raw, stored.metadata.importedAt);
  if (!product) throw new FineliError("FINELI_FORMAT", 502, { reason: "DATASET" });
  return { ...product, source: `${stored.metadata.source}, Release ${stored.metadata.release} (${stored.metadata.publishedOn})`,
    sourceUrl: stored.metadata.sourceUrl };
});
const index = products.map(product => ({ product, search: `${product.id.slice(7)} ${product.names?.fi || ""} ${product.names?.en || ""}`.normalize("NFKC").toLocaleLowerCase("fi") }));
const byId = new Map(products.map(product => [product.id, product]));
export const fineliDatasetMetadata = stored.metadata;
export const datasetProvider: ProductProvider = {
  async search(query, signal) {
    signal?.throwIfAborted();
    const q = query.trim().normalize("NFKC").toLocaleLowerCase("fi");
    if (q.length < 2) return { products: [], truncated: false };
    const tokens = q.split(/\s+/), matches = index.filter(row => tokens.every(token => row.search.includes(token)));
    return { products: structuredClone(matches.slice(0, fineliConfig.maxResults).map(row => row.product)),
      truncated: matches.length > fineliConfig.maxResults };
  },
  async get(id, signal): Promise<Product | null> {
    signal?.throwIfAborted(); return structuredClone(byId.get(id) || null);
  },
};
