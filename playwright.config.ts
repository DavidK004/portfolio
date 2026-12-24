import { defineConfig, devices } from "@playwright/test";
import { DUMMY_TELEGRAM_BOT_TOKEN, DUMMY_TELEGRAM_CHAT_ID, MOCK_SERVER_URL } from "./tests/mock-server/config.ts";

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
  webServer: [
    {
      command: "node tests/mock-server/server.ts",
      url: `${MOCK_SERVER_URL}/__mock/health`,
      reuseExistingServer: false,
      timeout: 10_000,
    },
    {
      command: "pnpm start",
      url: baseURL,
      env: {
        PORT: String(port),
        TELEGRAM_API_BASE_URL: MOCK_SERVER_URL,
        UMAMI_INTERNAL_URL: MOCK_SERVER_URL,
        TELEGRAM_BOT_TOKEN: DUMMY_TELEGRAM_BOT_TOKEN,
        TELEGRAM_CHAT_ID: DUMMY_TELEGRAM_CHAT_ID,
        CONTACT_MIN_SUBMIT_MS: "0",
        // Every E2E submission comes from 127.0.0.1; CONTACT-11 is a unit test.
        CONTACT_RATE_LIMIT_MAX: "1000",
      },
      // Never reuse: a leftover server on :3100 would be an older build. Startup takes under a second.
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
