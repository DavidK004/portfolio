import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./support/axe";

const PATH = "/projects/portfolio";

// The launch project's source decides which optional parts render (project-detail.md → Behavior).
// Only the frontmatter export is searched, so body text mentioning "live:" can't trip it.
const source = readFileSync(join(process.cwd(), "content/projects/portfolio.mdx"), "utf8");
const frontmatter = /^export const frontmatter = \{[\s\S]*?^\};/m.exec(source)?.[0];
if (frontmatter === undefined)
  throw new Error("content/projects/portfolio.mdx has no `export const frontmatter = {…};` block");
const hasLiveLink = /\blive:/.test(frontmatter);

// The More Projects grid switches on and off with the number of project files, as on /projects.
const projectCount = readdirSync(join(process.cwd(), "content/projects")).filter((name) =>
  name.endsWith(".mdx"),
).length;

// The standalone server (`pnpm start`, D-36) reads its build-time prerenders from `server/app` and writes the responses
// it renders at request time to `server/route-cache/APP_PAGE/<route hash>/$/…` (Next's incrementalCacheHandlerPath docs).
const STANDALONE_SERVER_DIR = join(process.cwd(), ".next/standalone/.next/server");
const UNKNOWN_SLUGS = ["does-not-exist", "also-missing"];

test("DETAIL-01: an unknown slug responds 404 with the not-found page", async ({ page, request }) => {
  const unknownSlugResponse = await page.goto(`/projects/${UNKNOWN_SLUGS[0]}`);
  expect(unknownSlugResponse?.status()).toBe(404);
  const unknownSlugText = await page.locator("main").innerText();
  expect(unknownSlugText).toMatch(/\S/);

  const unknownRouteResponse = await page.goto("/this-page-does-not-exist");
  expect(unknownRouteResponse?.status()).toBe(404);
  expect(unknownSlugText).toBe(await page.locator("main").innerText());

  const apiResponse = await request.get(`/projects/${UNKNOWN_SLUGS[1]}`);
  expect(apiResponse.status()).toBe(404);

  // The ISR cache handler that skips 404s (D-47) must leave the image optimizer's own disk cache alone.
  await page.goto(PATH);
  const imageUrl = await page.getByRole("list", { name: "Gallery" }).locator("img").first().getAttribute("src");
  expect(imageUrl).toMatch(/^\/_next\/image\?/);
  expect((await request.get(imageUrl!)).status()).toBe(200);
  const repeatImageResponse = await request.get(imageUrl!);
  expect(repeatImageResponse.headers()["x-nextjs-cache"]).toBe("HIT");

  // Nothing is written for an unknown slug, so random slugs can't fill the disk (DETAIL-12, D-47). The whole server
  // directory is searched, so both the prerender output and the request-time route cache are covered.
  expect(existsSync(join(STANDALONE_SERVER_DIR, "app/projects/portfolio.html"))).toBe(true);
  const unknownSlugEntries = () =>
    readdirSync(STANDALONE_SERVER_DIR, { recursive: true, encoding: "utf8" }).filter((entry) =>
      entry.split(sep).some((segment) => UNKNOWN_SLUGS.some((slug) => segment.startsWith(slug))),
    );
  await expect.poll(unknownSlugEntries, { timeout: 2000 }).toEqual([]);
});

test("DETAIL-02: h1 is the project title, followed by the summary", async ({ page }) => {
  await page.goto(PATH);
  const heading = page.locator("h1");
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText("Portfolio");
  const summary = page.locator("h1 + p");
  await expect(summary).not.toBeEmpty();
  const description = await page.locator('meta[name="description"]').getAttribute("content");
  expect(description).toBeTruthy();
  await expect(summary).toHaveText(description!);
});

test("DETAIL-03: View Code links to the repo; View Project only with a live link", async ({ page }) => {
  await page.goto(PATH);
  const viewCode = page.getByRole("link", { name: /^View Code/ });
  await expect(viewCode).toHaveAttribute("href", /^https:\/\/github\.com\//);
  await expect(viewCode).toHaveAttribute("target", "_blank");
  await expect(viewCode).toHaveAccessibleName(/\(opens in new tab\)$/);
  await expect(page.getByRole("link", { name: /^View Project/ })).toHaveCount(hasLiveLink ? 1 : 0);
});

test("DETAIL-04: gallery images load with alt text", async ({ page }) => {
  await page.goto(PATH);
  const images = page.getByRole("list", { name: "Gallery" }).locator("img");
  await expect(images).toHaveCount(4);
  for (const image of await images.all()) await expect(image).toHaveAttribute("alt", /\S/);
  await expect.poll(() => images.first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test("DETAIL-05: About the project is followed by the rendered MDX body", async ({ page }) => {
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 2, name: "About the project" })).toBeVisible();
  const prose = page.locator("[data-prose]");
  expect(await prose.locator("p").count()).toBeGreaterThan(0);
  const text = await prose.innerText();
  for (const rawMarkdown of [/^#{1,6} /m, /\*\*/, /\]\(/]) expect(text).not.toMatch(rawMarkdown);
});

test("DETAIL-06: the aside lists skills, contributors and dates", async ({ page }) => {
  await page.goto(PATH);
  const aside = page.getByRole("complementary", { name: "Project details" });
  await expect(aside.getByRole("heading", { level: 3 })).toHaveText(["Skills", "Contributors", "Information"]);
  // Only the list right after the "Skills" heading holds chips; the contributors are a list too.
  const skills = aside.getByRole("heading", { name: "Skills" }).locator("xpath=following-sibling::ul[1]");
  await expect(skills.getByRole("listitem")).toHaveText([
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Playwright",
  ]);
  const contributorLinks = aside.getByRole("link");
  await expect(contributorLinks).toHaveCount(1);
  await expect(contributorLinks).toHaveAccessibleName("David Katrinka (opens in new tab)");
  await expect(aside.getByText("Started 28 November 2026")).toBeVisible();
  await expect(aside.getByText("In progress")).toBeVisible();
});

test("DETAIL-07: the aside is beside the body at 1440 and below it at 390", async ({ page }) => {
  const boxes = async (viewport: { width: number; height: number }) => {
    await page.setViewportSize(viewport);
    await page.goto(PATH);
    const body = await page.locator('section[aria-labelledby="about-project-heading"]').boundingBox();
    const aside = await page.getByRole("complementary", { name: "Project details" }).boundingBox();
    return { body: body!, aside: aside! };
  };
  const desktop = await boxes({ width: 1440, height: 900 });
  expect(desktop.aside.x).toBeGreaterThan(desktop.body.x + desktop.body.width);
  const mobile = await boxes({ width: 390, height: 844 });
  expect(mobile.aside.y).toBeGreaterThanOrEqual(mobile.body.y + mobile.body.height);
});

test("DETAIL-08: launch content has no More Projects", async ({ page }) => {
  test.skip(projectCount !== 1, "DETAIL-08 (e2e) covers the one-project launch content");
  await page.goto(PATH);
  await expect(page.getByRole("heading", { name: "More Projects" })).toHaveCount(0);
});

test("DETAIL-10: no axe violations at 1440 × 900 and 390 × 844", async ({ page }) => {
  await expectNoAxeViolations(page, PATH);
});

test("DETAIL-12: the page is prerendered at build time", () => {
  expect(existsSync(join(process.cwd(), ".next/server/app/projects/portfolio.html"))).toBe(true);
});

test("DETAIL-09: title and a working og:image", async ({ page, request }) => {
  await page.goto(PATH);
  await expect(page).toHaveTitle("Portfolio · David Katrinka");
  const content = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(content).toBeTruthy();
  // Build A has no SITE_URL, so the origin is the placeholder; the same path is served by the test server.
  const imageUrl = new URL(content!);
  const response = await request.get(imageUrl.pathname + imageUrl.search);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^image\/png/);
});
