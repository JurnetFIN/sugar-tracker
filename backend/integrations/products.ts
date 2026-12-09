import type { Product } from "../models/types";
import { productSchema } from "../validation/schemas";
import { fineliProvider, FineliError, type ProductProvider } from "./fineli/service";
import { datasetProvider } from "./fineli/dataset";
export { fineliProvider, createFineliProvider, FineliError } from "./fineli/service";
export type { ProductProvider } from "./fineli/service";
export function normalizeProduct(input: unknown): Product { return productSchema.parse(input); }
function configuredProvider(): ProductProvider {
  const mode = process.env.FINELI_MODE || "dataset";
  if (mode === "dataset") return datasetProvider;
  if (mode === "api") return fineliProvider;
  throw new FineliError("FINELI_FORMAT", 500, { reason: "CONFIG" });
}
export const nutritionProvider: ProductProvider = {
  search: (query, signal) => configuredProvider().search(query, signal),
  get: (id, signal) => configuredProvider().get(id, signal),
};
