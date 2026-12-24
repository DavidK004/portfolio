import { readFileSync } from "node:fs";
import { join } from "node:path";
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

const PROFILE_EMAIL = /^\s*email:\s*"([^"]+)"/m.exec(
  readFileSync(join(process.cwd(), "content/profile.ts"), "utf8"),
)?.[1];
const projectFrontmatter = /^export const frontmatter = \{[\s\S]*?^\};/m.exec(
  readFileSync(join(process.cwd(), "content/projects/portfolio.mdx"), "utf8"),
)?.[0];
const hasLiveLink = /\blive:/.test(projectFrontmatter ?? "");

const NETWORKS = [
  { name: "GitHub", network: "github" },
  { name: "LinkedIn", network: "linkedin" },
  { name: "Telegram", network: "telegram" },
  { name: "Email", network: "email" },
] as const;

test("ANALYTICS-04: tracked links carry their data-umami attributes", async ({ page }) => {
  test.slow();
  expect(PROFILE_EMAIL).toBeTruthy();

  await page.goto("/about");
  const scopes = [page.locator("footer"), page.getByRole("region", { name: "Contact me" })];
  for (const scope of scopes) {
    for (const { name, network } of NETWORKS) {
      const link = scope.getByRole("link", { name: new RegExp(`^${name}`) });
      await expect(link, name).toHaveAttribute("data-umami-event", "social-click");
      await expect(link, name).toHaveAttribute("data-umami-event-network", network);
    }
  }
  await expect(page.getByRole("link", { name: /^View CV/ })).toHaveAttribute("data-umami-event", "cv-open");

  await page.goto("/projects/portfolio");
  const viewCode = page.getByRole("link", { name: /^View Code/ });
  await expect(viewCode).toHaveAttribute("data-umami-event", "project-code");
  await expect(viewCode).toHaveAttribute("data-umami-event-slug", "portfolio");
  if (hasLiveLink) {
    const viewProject = page.getByRole("link", { name: /^View Project/ });
    await expect(viewProject).toHaveAttribute("data-umami-event", "project-live");
    await expect(viewProject).toHaveAttribute("data-umami-event-slug", "portfolio");
  } else {
    await expect(page.locator('[data-umami-event="project-live"]')).toHaveCount(0);
  }

  for (const path of ["/", "/about", "/projects/portfolio"]) {
    await page.goto(path);
    const leaked = await page.evaluate(
      (email) =>
        [...document.querySelectorAll("*")].filter((element) =>
          element
            .getAttributeNames()
            .some((name) => name.startsWith("data-umami-event-") && element.getAttribute(name) === email),
        ).length,
      PROFILE_EMAIL!,
    );
    expect(leaked, path).toBe(0);
  }
});
