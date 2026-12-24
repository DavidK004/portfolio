import { expect, test } from "@playwright/test";
import { INDEXABLE_PAGES } from "./support/pages";

test("SEO-03: with indexing off, robots.txt disallows everything and every page is noindex", async ({
  page,
  request,
}) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/^Disallow: \/$/m);
  expect(robots).not.toMatch(/^Allow:/m);

  // 404 pages: NF-03 (D-53)
  for (const { path } of INDEXABLE_PAGES) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  }
});

test(
  "SEO-03: with indexing on, robots.txt allows / and references the sitemap, and pages are indexable",
  { tag: "@launch" },
  async ({ page, request, baseURL }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).toContain(`Sitemap: ${baseURL}/sitemap.xml`);

    // 404 pages: NF-03 (D-53)
    for (const { path } of INDEXABLE_PAGES) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    }
  },
);

test(
  "SEO-01: every indexable page has a unique title, a 50–160 character description and its canonical",
  { tag: "@launch" },
  async ({ page, baseURL }) => {
    const titles: string[] = [];
    for (const { path } of INDEXABLE_PAGES) {
      await page.goto(path);
      titles.push(await page.title());
      const description = (await page.locator('meta[name="description"]').getAttribute("content")) ?? "";
      expect(description.length, `${path} description length`).toBeGreaterThanOrEqual(50);
      expect(description.length, `${path} description length`).toBeLessThanOrEqual(160);
      // SITE_URL + path, no trailing slash: the home page's canonical is the bare origin (seo-analytics.md).
      const expected = new URL(path, baseURL).href.replace(/\/$/, "");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", expected);
    }
    expect(new Set(titles).size).toBe(titles.length);
  },
);
