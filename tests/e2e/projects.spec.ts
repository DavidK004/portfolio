import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./support/axe";

// projects.md → Behavior: the grid-dependent criteria switch on and off with the number of project files.
const projectCount = readdirSync(join(process.cwd(), "content/projects")).filter((name) =>
  name.endsWith(".mdx"),
).length;
const nonFeaturedCount = projectCount - 1;

test('PROJ-01: h1 "Projects" then the subtitle', async ({ page }) => {
  await page.goto("/projects");
  const heading = page.locator("h1");
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText("Projects");
  await expect(page.locator("h1 + p")).toHaveText("What I've been building.");
});

test("PROJ-02: featured card", async ({ page }) => {
  await page.goto("/projects");
  const card = page.locator("main article").first();
  const cover = card.getByRole("img");
  await expect(cover).toHaveAttribute("alt", /\S/);
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(card.getByRole("heading", { level: 2, name: "Portfolio" })).toBeVisible();
  await expect(card.locator("p").first()).not.toBeEmpty();
  await expect(card.getByRole("listitem")).toHaveCount(0);
  await expect(card.getByRole("link", { name: "View Project" })).toHaveAttribute("href", "/projects/portfolio");
});

test("PROJ-03: launch content has no All Projects heading and no grid", async ({ page }) => {
  test.skip(projectCount !== 1, "PROJ-03 covers the one-project launch content");
  await page.goto("/projects");
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "All Projects" })).toHaveCount(0);
  await expect(page.locator("main").getByRole("list")).toHaveCount(0);
  await expect(page.locator("main [data-reveal]")).toHaveCount(0);
});

test("PROJ-06: grid columns", async ({ page }) => {
  test.skip(nonFeaturedCount < 2, "needs at least 2 non-featured projects");
  const cardTops = async (viewport: { width: number; height: number }) => {
    await page.setViewportSize(viewport);
    await page.goto("/projects");
    return page
      .getByRole("region", { name: "All Projects" })
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => (item as HTMLElement).offsetTop));
  };
  const desktop = await cardTops({ width: 1440, height: 900 });
  expect(desktop[0]).toBe(desktop[1]);
  const mobile = await cardTops({ width: 390, height: 844 });
  for (let index = 1; index < mobile.length; index += 1) expect(mobile[index]).toBeGreaterThan(mobile[index - 1]);
});

test("PROJ-07: the featured cover loads eagerly with high priority", async ({ page }) => {
  await page.goto("/projects");
  const cover = page.locator("main article").first().getByRole("img");
  await expect(cover).not.toHaveAttribute("loading", "lazy");
  await expect(cover).toHaveAttribute("fetchpriority", "high");
});

test("PROJ-07: grid covers lazy-load", async ({ page }) => {
  test.skip(nonFeaturedCount < 1, "needs at least 1 non-featured project");
  await page.goto("/projects");
  const images = page.getByRole("region", { name: "All Projects" }).getByRole("img");
  expect(await images.count()).toBe(nonFeaturedCount);
  for (const image of await images.all()) await expect(image).toHaveAttribute("loading", "lazy");
});

test("PROJ-08: no axe violations at 1440 × 900 and 390 × 844", async ({ page }) => {
  await expectNoAxeViolations(page, "/projects");
});
