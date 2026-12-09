import { test, expect } from "@playwright/test";
import { mapSKaupatProduct } from "../../backend/integrations/skaupat/mapper";
import { productRow } from "../fixtures/skaupat";
// Contract fixtures are intercepted only in tests, never used as application fallback data.
test("language persistence, product browsing, comparison, pagination and error states", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  const products = [mapSKaupatProduct(productRow().product, "513971200")!, mapSKaupatProduct(productRow({ id: "test-other", productDetails: {}, pricing: {}, name: "Toinen testituote" }).product, "513971200")!];
  const requests: URL[] = [];
  await page.route("**/api/catalog/products?*", async route => {
    const url = new URL(route.request().url()); requests.push(url); const query = url.searchParams.get("q");
    if (query === "errorzz") return route.fulfill({ status: 502, json: { error: { code: "UPSTREAM" } } });
    return route.fulfill({ json: { data: { products: query === "emptyzz" ? [] : products, offset: Number(url.searchParams.get("offset")), limit: 24, hasMore: url.searchParams.get("offset") === "0", storeId: "513971200", fetchedAt: new Date().toISOString() } } });
  });
  await page.goto("/products"); await expect(page.getByRole("heading", { name: "Tuotehaku", exact: true })).toBeVisible(); expect(requests).toHaveLength(0);
  await page.getByLabel("Tuotteen nimi tai hakusana").fill("kola"); await expect(page.locator("article.product-row")).toHaveCount(2);
  await expect(page.locator("article.product-row").first()).toContainText("4,99");
  await expect(page.locator("article.product-row").first()).toContainText("0,80");
  await expect(page.locator("article.product-row").first()).not.toContainText("5,79");
  await expect(page.locator("article.product-row").nth(1)).toContainText("Ei tietoa");
  await expect(page.locator("article.product-row").nth(1)).not.toContainText("0,00");
  for (const width of [360, 390, 768, 1440]) { await page.setViewportSize({ width, height: 900 }); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  await page.getByRole("combobox", { name: "Kieli", exact: true }).click(); await page.getByRole("option", { name: "English", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Product search", exact: true })).toBeVisible(); await expect(page.locator("article.product-row")).toContainText(["2-pack Coca-Cola Original Taste virvoitusjuoma muovipullo 1,5 L", "Toinen testituote"]);
  await page.reload(); await expect(page.getByRole("heading", { name: "Product search", exact: true })).toBeVisible();
  await page.getByLabel("Product name or search term").fill("cola"); await expect(page.locator("article.product-row")).toHaveCount(2);
  const compareButtons = page.locator("article.product-row").getByRole("button", { name: "Compare", exact: true }); await compareButtons.nth(0).click(); await compareButtons.nth(1).click(); await page.locator(".comparison-bar").getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Product comparison"); await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Next search page" }).click(); await expect.poll(() => requests.at(-1)?.searchParams.get("offset")).toBe("24");
  await page.getByLabel("Product name or search term").fill("emptyzz"); await expect(page.getByText("No products found. Try another search term.")).toBeVisible();
  await page.getByLabel("Product name or search term").fill("errorzz"); await expect(page.getByText(/Product search did not respond/)).toBeVisible(); expect(errors).toEqual([]);
});
