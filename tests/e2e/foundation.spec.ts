import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./support/axe";
import { cspViolations, recordCspViolations } from "./support/csp";
import { SHELL_PAGES } from "./support/pages";

test("FOUND-02: home loads without console errors or third-party requests", async ({ page, baseURL }) => {
  const siteOrigin = new URL(baseURL!).origin;
  const consoleErrors: string[] = [];
  const foreignRequests: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  // Uncaught exceptions arrive as `pageerror`, not as console messages.
  page.on("pageerror", (error) => consoleErrors.push(`Uncaught: ${error.message}`));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== siteOrigin) foreignRequests.push(request.url());
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  expect(consoleErrors).toEqual([]);
  expect(foreignRequests).toEqual([]);
});

test("FOUND-02: home has no axe violations at desktop and mobile sizes", async ({ page }) => {
  await expectNoAxeViolations(page, "/");
});

test("FOUND-02: no CSP violations on any registered page", async ({ page }) => {
  // One navigation per registered page, each waiting for network idle: ~4 s a page, so the default 30 s runs out.
  test.slow();
  await recordCspViolations(page);
  for (const shellPage of SHELL_PAGES) {
    // The init script runs again on each navigation, so each page starts with an empty list.
    await page.goto(shellPage.path);
    await page.waitForLoadState("networkidle");
    expect(await cspViolations(page), shellPage.path).toEqual([]);
  }
});
