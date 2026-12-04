import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const apiBase = "http://127.0.0.1:8000";
const out = (name: string) => fileURLToPath(new URL(`../../docs/images/${name}`, import.meta.url));

test.skip(process.env.SCREENSHOTS !== "1", "set SCREENSHOTS=1 to regenerate docs/images");
test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });

test.beforeEach(async ({ request }) => {
  expect((await request.post(`${apiBase}/api/v1/reset`)).ok()).toBeTruthy();
  expect((await request.post(`${apiBase}/api/v1/demo/load`)).ok()).toBeTruthy();
});

for (const [name, path] of [
  ["overview.png", "/"],
  ["exceptions.png", "/exceptions"],
  ["tax.png", "/tax"],
  ["asset.png", "/assets/BTC"],
  ["connections.png", "/connections"],
] as const) {
  test(`screenshot ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: out(name), fullPage: true });
  });
}

test("screenshot mobile.png", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: out("mobile.png"), fullPage: true });
});
