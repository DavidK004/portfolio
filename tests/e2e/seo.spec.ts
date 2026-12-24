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
