import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./test/e2e",
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    ...devices["Desktop Chrome"],
    serviceWorkers: "block",
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --config test/fixtures/playwright.yaml --out test-results/site",
    url: "http://127.0.0.1:4173",
    env: { PORT: "4173" },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
