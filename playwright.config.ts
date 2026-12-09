import { defineConfig, devices } from "@playwright/test";
import path from "node:path";
const environment = {
  FINELI_MODE: "dataset",
  DATABASE_MODE: "pglite", PGLITE_PATH: path.resolve(`.local/e2e-${Date.now()}`), E2E_AUTH: "true",
  E2E_SECRET: "local-test-only-never-deploy-0123456789", NEXTAUTH_SECRET: "local-session-only-never-deploy-0123456789",
  NEXTAUTH_URL: "http://127.0.0.1:3100",
};
Object.assign(process.env, environment);
export default defineConfig({
  testDir: "./tests/e2e", fullyParallel: false, workers: 1, retries: 0,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npm run db:migrate && npm run dev -- --port 3100", url: "http://127.0.0.1:3100", env: environment, reuseExistingServer: false, timeout: 120000 },
});
