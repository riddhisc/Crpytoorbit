import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const apiBase = "http://127.0.0.1:8000";
// This package is ESM, so __dirname does not exist here.
const sample = (name: string) => fileURLToPath(new URL(`../../sample-data/${name}`, import.meta.url));

async function loadDemo(request: APIRequestContext) {
  const load = await request.post(`${apiBase}/api/v1/demo/load`);
  expect(load.ok()).toBeTruthy();
}
async function ledgerTotal(request: APIRequestContext): Promise<number> {
  const response = await request.get(`${apiBase}/api/v1/ledger?page_size=1`);
  return (await response.json()).total as number;
}
async function matchRate(page: import("@playwright/test").Page): Promise<string> {
  return ((await page.getByTestId("match-rate").textContent()) ?? "").trim();
}

test.beforeEach(async ({ request }) => {
  const reset = await request.post(`${apiBase}/api/v1/reset`);
  expect(reset.ok()).toBeTruthy();
});

test("load sample data and see exceptions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try with sample data" }).click();
  await expect(page.getByTestId("match-rate")).toBeVisible();
  await page.getByRole("link", { name: "Reconcile" }).first().click();
  await expect(page).toHaveURL(/\/exceptions/);
  await expect(page.getByRole("button", { name: /^Review / }).first()).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
  expect(serious).toEqual([]);
});

test("export csv", async ({ page, request }) => {
  await loadDemo(request);
  await page.goto("/exceptions");
  const response = await request.get(`${apiBase}/api/v1/export/exceptions.csv`);
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["content-disposition"]).toContain("exceptions.csv");
});

test("import preview then commit", async ({ page, request }) => {
  expect(await ledgerTotal(request)).toBe(0);
  await page.goto("/connections");
  await page.getByRole("button", { name: /Import records/ }).first().click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "wazirx_trades.csv",
    mimeType: "text/csv",
    buffer: readFileSync(sample("wazirx_trades.csv")),
  });
  await expect(page.getByText("Ready").first()).toBeVisible();
  expect(await ledgerTotal(request)).toBe(0);
  await page.getByRole("button", { name: "Import and reconcile" }).click();
  await expect.poll(() => ledgerTotal(request), { timeout: 30_000 }).toBeGreaterThan(0);
});

test("resolving an exception updates the match rate", async ({ page, request }) => {
  await loadDemo(request);
  await page.goto("/");
  const before = await matchRate(page);
  await page.goto("/exceptions?status=open");
  await page.getByRole("button", { name: /^Review / }).first().click();
  const choices = page.getByRole("list", { name: "Resolution choices" }).getByRole("button");
  await expect(choices.first()).toBeVisible();
  await choices.first().click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.goto("/");
  await expect(page.getByTestId("match-rate")).not.toHaveText(before);
});

const SECOND_YEAR_CSV = [
  "Date,Market,Side,Price (INR),Volume,Total (INR),Fee,Fee Currency",
  "2025-05-01 10:00:00,BTC/INR,Buy,6000000,0.01,60000,60,INR",
  "2025-06-01 10:00:00,BTC/INR,Sell,7000000,0.005,35000,35,INR",
].join("\n");

test("tax financial year switch", async ({ page, request }) => {
  await loadDemo(request);
  // The sample data sits in one financial year, so add a sale in the next one.
  const upload = await request.post(`${apiBase}/api/v1/imports`, {
    multipart: { files: { name: "wazirx-fy2.csv", mimeType: "text/csv", buffer: Buffer.from(SECOND_YEAR_CSV) } },
  });
  expect(upload.ok()).toBeTruthy();
  const { job_id: jobId } = await upload.json();
  await expect
    .poll(async () => (await (await request.get(`${apiBase}/api/v1/imports/${jobId}`)).json()).status, {
      timeout: 60_000,
    })
    .toBe("done");

  await page.goto("/tax");
  const select = page.getByLabel("Financial year");
  await expect(select).toBeVisible();
  const options = await select.locator("option").allTextContents();
  expect(options.length).toBeGreaterThanOrEqual(2);
  const current = await select.inputValue();
  const other = options.find((label) => label !== current) as string;
  const before = ((await page.getByTestId("tax-total").textContent()) ?? "").trim();
  await select.selectOption({ label: other });
  await expect(page.getByTestId("tax-total")).not.toHaveText(before);
});

test("asset page shows purchase lots", async ({ page, request }) => {
  await loadDemo(request);
  await page.goto("/assets/BTC");
  await expect(page.getByRole("heading", { name: "Purchase lots" })).toBeVisible();
  await expect(page.getByRole("link", { name: /All assets/ })).toBeVisible();
});

test("privacy toggle blurs amounts", async ({ page, request }) => {
  await loadDemo(request);
  await page.goto("/ledger");
  const amount = page.locator(".m").first();
  await expect(amount).toHaveAttribute("data-blur", "false");
  await page.getByRole("button", { name: "Hide amounts" }).click();
  await expect(amount).toHaveAttribute("data-blur", "true");
  await expect(page.getByRole("button", { name: "Show amounts" })).toHaveAttribute("aria-pressed", "true");
  expect(await amount.evaluate((el) => getComputedStyle(el).filter)).toContain("blur");
});

test("/import redirects to connections", async ({ page }) => {
  await page.goto("/import");
  await expect(page).toHaveURL(/\/connections/);
});
