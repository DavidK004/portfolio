import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations } from "./support/axe";
import { NOT_FOUND_PAGES } from "./support/pages";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

async function boundsOf(locator: ReturnType<Page["locator"]>) {
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error("element has no box");
  return bounds;
}

async function expectTitleAndSingleNoindex(page: Page): Promise<void> {
  for (const { path } of NOT_FOUND_PAGES) {
    await page.goto(path);
    await expect(page).toHaveTitle("Page not found · David Katrinka");
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveCount(1);
    await expect(robots).toHaveAttribute("content", "noindex");
  }
}

test('NF-01: unknown routes respond 404 and render "Page not found"', async ({ page, request }) => {
  const paths = [...NOT_FOUND_PAGES.map(({ path }) => path), "/projects/portfolio/extra", "/about/extra"];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }
  for (const { path } of NOT_FOUND_PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  }
});

test("NF-02: links back to Home and Projects", async ({ page }) => {
  for (const { path } of NOT_FOUND_PAGES) {
    await page.setViewportSize(MOBILE);
    await page.goto(path);
    const main = page.getByRole("main");
    const home = main.getByRole("link", { name: "Back to Home" });
    const projects = main.getByRole("link", { name: "View Projects" });
    await expect(home).toHaveAttribute("href", "/");
    await expect(projects).toHaveAttribute("href", "/projects");

    const homeMobile = await boundsOf(home);
    const projectsMobile = await boundsOf(projects);
    expect(projectsMobile.y, `${path} stacked`).toBeGreaterThanOrEqual(homeMobile.y + homeMobile.height);
    expect(projectsMobile.width, `${path} equal widths`).toBeCloseTo(homeMobile.width, 0);

    await page.setViewportSize(DESKTOP);
    expect((await boundsOf(projects)).y, `${path} one row`).toBe((await boundsOf(home)).y);
  }
});

test("NF-03: title and a single noindex robots tag with indexing off", async ({ page }) => {
  await expectTitleAndSingleNoindex(page);
});

test("NF-03: title and a single noindex robots tag with indexing on", { tag: "@launch" }, async ({ page }) => {
  await expectTitleAndSingleNoindex(page);
});

test("NF-04: the decorative 404 is hidden from assistive technology", async ({ page }) => {
  for (const { path } of NOT_FOUND_PAGES) {
    await page.setViewportSize(MOBILE);
    await page.goto(path);
    const main = page.getByRole("main");
    const code = main.getByText("404", { exact: true });
    await expect(code).toHaveAttribute("aria-hidden", "true");
    expect(await main.ariaSnapshot()).not.toContain("404");
    await expect(code).toHaveCSS("font-size", "40px");

    await page.setViewportSize(DESKTOP);
    await expect(code).toHaveCSS("font-size", "64px");
  }
});

test("NF-05: no axe violations at 1440 × 900 and 390 × 844", async ({ page }) => {
  for (const { path } of NOT_FOUND_PAGES) {
    await expectNoAxeViolations(page, path);
  }
});

test("NF-07: leaving the 404 page client-side keeps the site's body colours", async ({ page, request }) => {
  const readColours = () =>
    page.evaluate(() => {
      const { backgroundColor, color } = getComputedStyle(document.body);
      return { backgroundColor, color };
    });

  await page.goto("/");
  const baseline = await readColours();

  for (const { path } of NOT_FOUND_PAGES) {
    await page.goto(path);
    // A sentinel on window survives only a client-side navigation; a full document load would drop it.
    await page.evaluate(() => Object.assign(window, { notFoundProbe: true }));
    await page.getByRole("main").getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => "notFoundProbe" in window), path).toBe(true);
    expect(await readColours(), path).toEqual(baseline);
  }

  await page.goto("/this-page-does-not-exist");
  await page.getByRole("main").getByRole("link", { name: "Back to Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await page.goForward();
  await expect(page).toHaveURL(/\/$/);
  expect(await readColours()).toEqual(baseline);

  for (const { path } of NOT_FOUND_PAGES) {
    const html = await (await request.get(path)).text();
    expect(html, path).not.toMatch(/body\s*\{/);
  }
});
