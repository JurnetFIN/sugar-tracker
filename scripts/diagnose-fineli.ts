import "dotenv/config";
import { createFineliProvider, FineliError } from "../backend/integrations/fineli/service";
import { nutritionProvider } from "../backend/integrations/products";
const args = process.argv.slice(2);
const profiles = args.includes("--compare") ? ["application", "declared-client", "site-context", "combined"] : [args.includes("--api") ? "application" : "configured"];
const output = [];
for (const profile of profiles) {
  const provider = profile === "configured" ? nutritionProvider : createFineliProvider(async (url, options) => {
    const headers = new Headers(options?.headers);
    if (profile === "declared-client" || profile === "combined") headers.set("User-Agent", "SugarTracker/0.1.0");
    if (profile === "site-context" || profile === "combined") {
      headers.set("Origin", "https://fineli.fi"); headers.set("Referer", "https://fineli.fi/fineli/fi/");
      headers.set("Accept-Language", "fi"); headers.set("Content-Type", "application/json");
    }
    return fetch(url, { ...options, headers });
  });
  try {
    const results = await provider.search(args.find(value => !value.startsWith("--")) || "omena");
    const apple = await provider.get("fineli:11060");
    output.push({ profile, ok: true, count: results.products.length, truncated: results.truncated,
      apple: apple && { id: apple.id, name: apple.name, unit: apple.unit, sugarPer100: apple.sugarPer100, energyKcalPer100: apple.energyPer100 } });
  } catch (error) {
    const failure = error instanceof FineliError ? error : new FineliError("FINELI_UPSTREAM");
    output.push({ profile, ok: false, code: failure.code, ...failure.details });
  }
}
console.log(JSON.stringify(output, null, 2)); if (output.every(result => !result.ok)) process.exitCode = 1;
