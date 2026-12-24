import { expect, test } from "@playwright/test";
import { SHELL_PAGES } from "./support/pages";

const SCRIPT_SELECTOR = 'script[src="/stats/script.js"]';

test("ANALYTICS-01: without UMAMI_WEBSITE_ID there is no script and no /stats request", async ({ page }) => {
  test.slow();
  const statsRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/stats/")) statsRequests.push(request.url());
  });
  for (const shellPage of SHELL_PAGES) {
    await page.goto(shellPage.path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator(SCRIPT_SELECTOR), shellPage.path).toHaveCount(0);
  }
  expect(statsRequests).toEqual([]);
});

test("ANALYTICS-02: one deferred first-party script, no other origin, no cookies @launch", async ({
  page,
  baseURL,
}) => {
  test.slow();
  const siteOrigin = new URL(baseURL!).origin;
  const foreignRequests: string[] = [];
  const responses: { url: string; setCookie: string | null; status: number }[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== siteOrigin) foreignRequests.push(request.url());
  });
  page.on("response", async (response) => {
    responses.push({
      url: response.url(),
      setCookie: await response.headerValue("set-cookie"),
      status: response.status(),
    });
  });
  for (const shellPage of SHELL_PAGES) {
    await page.goto(shellPage.path);
    await page.waitForLoadState("networkidle");
    const script = page.locator(SCRIPT_SELECTOR);
    await expect(script, shellPage.path).toHaveCount(1);
    await expect(script, shellPage.path).toHaveAttribute("defer", "");
    await expect(script, shellPage.path).toHaveAttribute("data-host-url", "/stats");
    await expect(script, shellPage.path).toHaveAttribute("data-do-not-track", "true");
    expect(await page.evaluate(() => document.cookie), shellPage.path).toBe("");
  }
  expect(foreignRequests).toEqual([]);
  expect(responses.filter((response) => response.setCookie !== null)).toEqual([]);
  const scriptResponse = responses.find((response) => new URL(response.url).pathname === "/stats/script.js");
  expect(scriptResponse?.status).toBe(200);
});
