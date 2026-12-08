import "dotenv/config";
import { skaupatConfig } from "../backend/integrations/skaupat/config";
import { CatalogError, createCatalogService } from "../backend/integrations/skaupat/service";

const args = process.argv.slice(2);
const input = { query: args.find(value => value !== "--compare") || "kola", storeId: skaupatConfig.defaultStoreId,
  language: "fi" as const, offset: 0, limit: 24 };
const compare = args.includes("--compare");
const profiles = compare ? ["application", "without-origin", "without-client-identification", "without-client-context"] as const : ["application"] as const;
const results = [];
for (const profile of profiles) {
  // Diagnostic-only comparison of the public, non-secret request fields supplied by the user.
  // No automatic fallback or browser-cookie/session replay is added to the application.
  const service = createCatalogService(async (url, options) => {
    const headers = new Headers(options?.headers);
    if (profile === "without-origin" || profile === "without-client-context") headers.delete("Origin");
    if (profile === "without-client-identification" || profile === "without-client-context") {
      headers.delete("x-client-name"); headers.delete("x-client-version");
    }
    return fetch(url, { ...options, headers });
  });
  try {
    const page = await service(input);
    results.push({ profile, ok: true, products: page.products.length, total: page.total });
  } catch (error) {
    const failure = error instanceof CatalogError ? error : new CatalogError("UPSTREAM");
    results.push({ profile, ok: false, error: { code: failure.code, ...failure.details } });
  }
}
console.log(JSON.stringify({ node: process.version, storeId: input.storeId, results }, null, 2));
if (results.every(result => !result.ok)) process.exitCode = 1;
