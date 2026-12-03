// Cross-platform wrapper: sets SCREENSHOTS=1 (works in Windows Command Prompt too) and runs Playwright.
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["playwright", "test", "e2e/screenshots.spec.ts"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, SCREENSHOTS: "1" },
});
process.exit(result.status ?? 1);
