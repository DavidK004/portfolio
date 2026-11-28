import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
const isCI = Boolean(process.env.CI);

// Always a production build on :3100, never the dev server on :3000.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  // An array so later specs can append the Telegram/Umami mock server.
  webServer: [
    {
      command: "pnpm start",
      url: baseURL,
      env: { PORT: String(port) },
      // Never reuse: a leftover server on :3100 would be an older build. Startup takes under a second.
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
