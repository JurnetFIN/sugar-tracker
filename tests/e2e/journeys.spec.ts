import { test, expect, type Page } from "@playwright/test";
async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
test("existing diary CRUD, snapshots, statistics, label comparison and deletion", async ({ page, context, baseURL }) => {
  await page.addInitScript(() => { try { localStorage.setItem("sugartracker.language", "en"); } catch {} });
  await page.goto("/food"); await expect(page.getByRole("heading", { name: /Sign in to use/ })).toBeVisible();
  const login = await context.request.post("/api/test-session", { headers: { origin: baseURL!, "x-test-secret": process.env.E2E_SECRET! } }); expect(login.status()).toBe(200);
  await page.goto("/dashboard"); await expect(page.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Food diary", exact: true }).click();
  await page.getByLabel("Food name", { exact: true }).fill("11060");
  await page.getByRole("row").filter({ hasText: /APPLE, DOMESTIC, WITHOUT SKIN/ }).first().click();
  await page.getByLabel("Quantity (g)", { exact: true }).fill("150"); await page.getByRole("button", { name: "Add food entry", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  const food = page.locator("article.entry"); await expect(food).toHaveCount(1); await expect(food).toContainText("12.32 g");
  await food.getByRole("button", { name: "Edit", exact: true }).click(); await page.getByLabel("Quantity (g)", { exact: true }).fill("200"); await page.getByRole("button", { name: "Save", exact: true }).click(); await expect(food).toContainText("16.42 g");
  await page.getByRole("link", { name: "Activity diary", exact: true }).click();
  await page.getByLabel("Duration (minutes)").fill("45"); await page.getByRole("button", { name: "Add activity", exact: true }).click();
  const activity = page.locator("article.entry"); await expect(activity).toHaveCount(1); await expect(activity).toContainText("No weight recorded");
  await activity.getByRole("button", { name: "Edit", exact: true }).click(); await page.getByLabel("Duration (minutes)").fill("30"); await page.getByRole("button", { name: "Save", exact: true }).click(); await expect(activity).toContainText("30 min");
  await page.getByRole("link", { name: "Statistics", exact: true }).click(); await select(page, "Group by", "Weekly"); await page.getByText("Exact daily and weekly values").click(); await expect(page.getByRole("table")).toContainText("16.42");
  await page.getByRole("link", { name: "Foods and nutrition", exact: true }).click();
  const comparison = page.locator("article.panel");
  await page.getByLabel("Food name", { exact: true }).fill("11060");
  await page.getByRole("row").filter({ hasText: /APPLE, DOMESTIC, WITHOUT SKIN/ }).first().click();
  // A row click starts an async detail request; changing the query cancels it.
  await expect(comparison).toHaveCount(1);
  await expect(comparison.getByRole("heading", { name: "APPLE, DOMESTIC, WITHOUT SKIN", exact: true })).toBeVisible();
  await page.getByLabel("Food name", { exact: true }).fill("kaurahiutale");
  await page.getByRole("row").filter({ hasText: /OAT/ }).first().click();
  await expect(comparison).toHaveCount(2);
  await expect(comparison.getByRole("heading", { name: "APPLE, DOMESTIC, WITHOUT SKIN", exact: true })).toBeVisible();
  await expect(comparison.getByRole("heading", { name: /OAT/ })).toHaveCount(1);
  await page.getByRole("link", { name: "Settings", exact: true }).click(); await page.getByLabel("Default body weight (kg, optional)").fill("70"); await page.getByRole("button", { name: "Save preferences" }).click(); await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await page.reload(); await expect(page.getByLabel("Default body weight (kg, optional)")).toHaveValue("70");
  for (const route of ["Food diary", "Activity diary"]) {
    await page.getByRole("link", { name: route, exact: true }).click(); await page.locator("article.entry").getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click(); await expect(page.locator("article.entry")).toHaveCount(0);
  }
  await page.getByRole("link", { name: "Settings", exact: true }).click(); await page.getByLabel("Deletion confirmation").fill("DELETE"); await page.getByRole("button", { name: "Delete account and data" }).click(); await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(`${baseURL}/`); expect((await context.request.get("/api/preferences")).status()).toBe(401);
});
