import "dotenv/config";
import { skaupatConfig } from "../backend/integrations/skaupat/config";
import { CatalogError, createCatalogService } from "../backend/integrations/skaupat/service";

try {
  const page = await createCatalogService()({ query: process.argv[2] || "kola", storeId: skaupatConfig.defaultStoreId,
    language: "fi", offset: 0, limit: 1 });
  console.log(JSON.stringify({ ok: true, products: page.products.length, fetchedAt: page.fetchedAt }, null, 2));
} catch (error) {
  const failure = error instanceof CatalogError ? error : new CatalogError("UPSTREAM");
  console.error(JSON.stringify({ ok: false, error: { code: failure.code, ...failure.details } }, null, 2));
  process.exitCode = 1;
}
