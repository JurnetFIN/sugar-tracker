import { describe, expect, it } from "vitest";
import { localProvider, searchProducts } from "../../backend/integrations/products";
describe("Legacy diary provider boundary", () => {
  it("searches Finnish example names", async () => expect((await localProvider.search("kaurajuoma"))[0].unit).toBe("ml"));
  it("does not substitute unrelated products for empty results", async () => expect(await localProvider.search("not-a-product")).toEqual([]));
  it("labels diary results as fictional", async () => { const result = await searchProducts("yogurt"); expect(result.mode).toBe("local"); expect(result.notice).toContain("Fictional"); });
  it("looks up the server-side nutrition snapshot by ID", async () => { expect((await localProvider.get("demo-yogurt"))?.sugarPer100).toBe(11); expect(await localProvider.get("unknown")).toBeNull(); });
});
