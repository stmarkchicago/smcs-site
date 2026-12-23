import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests against the production build (npm run build first).
 * The server is started on port 3000 unless one is already listening there.
 */
export default defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.ts$/,
  globalSetup: "./tests/setup/mockups.ts",
  timeout: 60_000,
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "tools/out/playwright-report" }]],
  outputDir: "tools/out/test-results",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run start",
    url: "http://127.0.0.1:3000/robots.txt",
    reuseExistingServer: true,
    timeout: 60_000,
    env: { PORT: "3000", AUTH_MODE: "dev", ALLOW_DEV_AUTH: "true", SESSION_SECRET: "playwright-test-secret", SITE_CACHE_TTL_MS: "0", SHOW_CONFIRM_MARKS: "true", CMS_DATA_DIR: "tools/out/cms-test", CMS_MEDIA_DIR: "tools/out/cms-test/media" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
