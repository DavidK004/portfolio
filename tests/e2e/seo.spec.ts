import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { pngSize } from "./support/og";
import { INDEXABLE_PAGES, NOT_FOUND_PAGES } from "./support/pages";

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

test(
  "SEO-04: every indexable page has og:title, og:description, og:url, og:image and twitter:card, and the image is a 1200 × 630 PNG",
  { tag: "@launch" },
  async ({ page, request, baseURL }) => {
    for (const { path } of INDEXABLE_PAGES) {
      await page.goto(path);
      const content = async (selector: string) => (await page.locator(selector).getAttribute("content")) ?? "";
      for (const selector of [
        'meta[property="og:title"]',
        'meta[property="og:description"]',
        'meta[property="og:url"]',
        'meta[property="og:image"]',
        'meta[name="twitter:card"]',
      ]) {
        expect(await content(selector), `${path} ${selector}`).not.toBe("");
      }
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(await content('meta[property="og:url"]'), `${path} og:url`).toBe(canonical);

      const imageUrl = new URL(await content('meta[property="og:image"]'));
      expect(imageUrl.origin, `${path} image origin`).toBe(new URL(baseURL!).origin);
      const response = await request.get(imageUrl.pathname + imageUrl.search);
      expect(response.status(), `${path} image status`).toBe(200);
      expect(response.headers()["content-type"], `${path} image type`).toMatch(/^image\/png/);
      expect(pngSize(await response.body()), `${path} image size`).toEqual({ width: 1200, height: 630 });
    }
  },
);

test(
  "SEO-02: sitemap.xml lists exactly the indexable pages and every project, and no 404 URL",
  { tag: "@launch" },
  async ({ request, baseURL }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/xml/);

    const locations = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    const projectSlugs = readdirSync(join(process.cwd(), "content/projects"))
      .filter((name) => name.endsWith(".mdx"))
      .map((name) => name.replace(/\.mdx$/, ""));
    // The home page is the bare origin, like its canonical.
    const expected = [
      baseURL,
      `${baseURL}/projects`,
      `${baseURL}/about`,
      `${baseURL}/contact`,
      ...projectSlugs.map((slug) => `${baseURL}/projects/${slug}`),
    ];
    expect([...locations].sort()).toEqual([...expected].sort());

    for (const { path } of NOT_FOUND_PAGES) expect(locations).not.toContain(`${baseURL}${path}`);
  },
);

test("SEO-05: / and /about have one Person, the project page a CreativeWork", async ({ page }) => {
  async function jsonLdBlocks(path: string): Promise<Record<string, unknown>[]> {
    await page.goto(path);
    const texts = await page.locator('script[type="application/ld+json"]').allTextContents();
    return texts.map((text) => JSON.parse(text));
  }

  for (const path of ["/", "/about"]) {
    const blocks = await jsonLdBlocks(path);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({
      "@type": "Person",
      name: "David Katrinka",
      jobTitle: "Junior Frontend Developer",
    });
  }

  const [work] = await jsonLdBlocks("/projects/portfolio");
  expect(work).toMatchObject({ "@type": "CreativeWork", name: "Portfolio" });
});

test("SEO-07: every indexable page links the icon, apple-touch-icon and manifest, which all load", async ({
  page,
  request,
}) => {
  let checkedAssets = false;
  for (const { path } of INDEXABLE_PAGES) {
    await page.goto(path);

    const svgIcon = page.locator('link[rel="icon"][type="image/svg+xml"]');
    await expect(svgIcon, `${path} svg icon link`).toHaveCount(1);
    const appleIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleIcon, `${path} apple-touch-icon link`).toHaveCount(1);
    const manifest = page.locator('link[rel="manifest"]');
    await expect(manifest, `${path} manifest link`).toHaveCount(1);

    for (const href of await page
      .locator('link[rel~="icon"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) {
      expect(href, `${path} icon link`).not.toContain("favicon.ico");
    }

    // The assets are shared by every page, so fetch them once.
    if (checkedAssets) continue;
    checkedAssets = true;

    const svgResponse = await request.get((await svgIcon.getAttribute("href"))!);
    expect(svgResponse.status()).toBe(200);
    expect(svgResponse.headers()["content-type"]).toMatch(/image\/svg\+xml/);

    const appleResponse = await request.get((await appleIcon.getAttribute("href"))!);
    expect(appleResponse.status()).toBe(200);
    expect(appleResponse.headers()["content-type"]).toMatch(/^image\/png/);
    expect(pngSize(await appleResponse.body())).toEqual({ width: 180, height: 180 });

    const manifestResponse = await request.get((await manifest.getAttribute("href"))!);
    expect(manifestResponse.status()).toBe(200);
    expect((await manifestResponse.json()).theme_color).toBe("#171725");
  }
});
