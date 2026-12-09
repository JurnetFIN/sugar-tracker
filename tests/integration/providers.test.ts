import { describe, expect, it, vi } from "vitest";
import { createFineliProvider } from "../../backend/integrations/fineli/service";
import { datasetProvider, fineliDatasetMetadata } from "../../backend/integrations/fineli/dataset";
import { mapFineliFood, validFineliComponents } from "../../backend/integrations/fineli/mapper";
import { fineliFood, fineliComponents } from "../fixtures/fineli";
import { fineliConfig } from "../../backend/integrations/fineli/config";
import stored from "../../data/fineli/foods.json";
import { productSchema } from "../../backend/validation/schemas";
const fetched = "2026-12-09T00:00:00Z";

describe("Fineli composition mapping", () => {
  it("maps bilingual identities and converts kJ to kcal without treating kJ as kcal", () => {
    const food = mapFineliFood(fineliFood(), fetched)!;
    expect(food.id).toBe("fineli:11060"); expect(food.unit).toBe("g"); expect(food.names?.en).toContain("Apple");
    expect(food.sugarPer100).toBeCloseTo(8.21); expect(food.energyPer100).toBeCloseTo(169.577499389648 / 4.184);
    expect(food.source).toBe("THL / Fineli"); expect(food.fetchedAt).toBe(fetched);
  });
  it("does not infer nutrients from positional arrays, energyKcal or invalid numbers", () => {
    for (const sugar of [null, undefined, "8.2", -1, 101, Infinity]) {
      expect(mapFineliFood(fineliFood({ sugar }), fetched)!.sugarPer100).toBeNull();
    }
    expect(mapFineliFood(fineliFood({ sugar: 0 }), fetched)!.sugarPer100).toBe(0);
    expect(mapFineliFood(fineliFood({ energy: null, energyKcal: 100, data: [100] }), fetched)!.energyPer100).toBeNull();
  });
  it("rejects incompatible bases and malformed identities", () => {
    expect(mapFineliFood(fineliFood({ unit: "ML" }), fetched)).toBeNull();
    expect(mapFineliFood(fineliFood({ amount: 150 }), fetched)).toBeNull();
    expect(mapFineliFood(fineliFood({ id: "11060" }), fetched)).toBeNull();
    expect(validFineliComponents(fineliComponents)).toBe(true);
    expect(validFineliComponents([{ code: "SUGAR", unitOfMeasurement: { code: "MG" } }])).toBe(false);
  });
});

describe("Fineli API service", () => {
  it("encodes searches, caches them, validates component units and retrieves detail by ID", async () => {
    const fetcher = vi.fn<typeof fetch>(async url => {
      const request = new URL(String(url));
      return Response.json(request.pathname.endsWith("components") ? fineliComponents : request.search ? [fineliFood()] : fineliFood());
    });
    const provider = createFineliProvider(fetcher);
    const first = await provider.search("omena & päärynä"); first.products[0].sugarPer100 = 0;
    expect((await provider.search("omena & päärynä")).products[0].sugarPer100).toBeCloseTo(8.21);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const url = new URL(String(fetcher.mock.calls.find(call => new URL(String(call[0])).search)![0]));
    expect(url.searchParams.get("q")).toBe("omena & päärynä");
    expect((await provider.get("fineli:11060"))?.names?.fi).toContain("Omena"); expect(fetcher).toHaveBeenCalledTimes(3);
    expect(await provider.get("demo-yogurt")).toBeNull();
  });
  it("keeps empty results empty and rejects changed envelopes without fictional fallback", async () => {
    const provider = createFineliProvider(async url => Response.json(String(url).endsWith("components") ? fineliComponents : []));
    expect((await provider.search("zzempty")).products).toEqual([]);
    await expect(createFineliProvider(async () => Response.json({ result: [] })).search("omena")).rejects.toMatchObject({ code: "FINELI_FORMAT" });
  });
  it("reports provider denials/challenges and rate limiting explicitly", async () => {
    await expect(createFineliProvider(async () => new Response("challenge", { status: 403, headers: { server: "cloudflare", "cf-mitigated": "challenge" } })).search("omena"))
      .rejects.toMatchObject({ code: "FINELI_FORBIDDEN", details: { denialKind: "challenge" } });
    await expect(createFineliProvider(async () => new Response(null, { status: 429 })).search("omena"))
      .rejects.toMatchObject({ code: "FINELI_RATE_LIMIT", status: 429 });
  });
  it("rejects mismatched detail IDs, validates units and aborts timed out calls", async () => {
    await expect(createFineliProvider(async url => Response.json(String(url).endsWith("components") ? fineliComponents : fineliFood({ id: 1 }))).get("fineli:11060"))
      .rejects.toMatchObject({ code: "FINELI_FORMAT" });
    const original = fineliConfig.timeoutMs; fineliConfig.timeoutMs = 5;
    try {
      await expect(createFineliProvider(async (_url, options) => new Promise((_resolve, reject) => {
        options!.signal!.addEventListener("abort", () => reject(options!.signal!.reason));
      })).search("omena")).rejects.toMatchObject({ code: "FINELI_TIMEOUT" });
    } finally { fineliConfig.timeoutMs = original; }
  });
});

describe("Official local Fineli dataset", () => {
  it("contains the imported real release and supports both language searches without network access", async () => {
    expect(fineliDatasetMetadata.foodCount).toBe(4238); expect(fineliDatasetMetadata.release).toBe("20.0");
    expect((await datasetProvider.search("omena")).products.length).toBeGreaterThan(0);
    expect((await datasetProvider.search("apple")).products.length).toBeGreaterThan(0);
    expect((await datasetProvider.get("fineli:11060"))?.source).toContain("2019-06-27");
    expect((await datasetProvider.search("zznotanactualfoodzz")).products).toEqual([]);
  });
  it("preserves source objects and does not expose fixtures as real food", async () => {
    const food = await datasetProvider.get("fineli:11060"); const sugar = food!.sugarPer100; food!.sugarPer100 = 0;
    expect((await datasetProvider.get("fineli:11060"))?.sugarPer100).toBe(sugar);
    expect(await datasetProvider.get("demo-yogurt")).toBeNull();
  });
  it("validates every imported food structurally and retains the six missing nutrient records", () => {
    for (const raw of stored.foods) expect(productSchema.safeParse(mapFineliFood(raw, stored.metadata.importedAt)).success).toBe(true);
    expect(stored.foods.filter(food => food.sugar === null)).toHaveLength(6);
    expect(stored.foods.filter(food => food.energy === null)).toHaveLength(6);
  });
});
