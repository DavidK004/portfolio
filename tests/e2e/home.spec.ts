import { expect, test } from "@playwright/test";
import { profile } from "../../content/profile";
import { skillCategories, skills } from "../../content/skills";
import { pickFeaturedSkills } from "../../src/lib/content/select";
import { expectNoAxeViolations } from "./support/axe";

const expectedFeaturedSkills = pickFeaturedSkills(skills, skillCategories);
const categoryLabel = (categoryId: string) =>
  skillCategories.find((category) => category.id === categoryId)?.label ?? `missing category ${categoryId}`;

test('HOME-01: one h1 reading "Hi, I\'m David Junior Frontend Developer"', async ({ page }) => {
  await page.goto("/");
  const heading = page.locator("h1");
  await expect(heading).toHaveCount(1);
  const text = (await heading.textContent())?.replace(/\s+/g, " ").trim();
  expect(text).toBe("Hi, I'm David Junior Frontend Developer");
  await expect(heading).toHaveAccessibleName("Hi, I'm David Junior Frontend Developer");
});

test("HOME-02: subtitle equals profile.tagline", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1 + p")).toHaveText(profile.tagline);
});

test("HOME-03: About Me then View Projects by Tab after the h1", async ({ page }) => {
  await page.goto("/");
  const aboutLink = page.getByRole("link", { name: "About Me", exact: true });
  const projectsLink = page.getByRole("link", { name: "View Projects", exact: true });
  await expect(aboutLink).toHaveAttribute("href", "/about");
  await expect(projectsLink).toHaveAttribute("href", "/projects");

  await page.locator("#main-content").focus();
  await page.keyboard.press("Tab");
  await expect(aboutLink).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(projectsLink).toBeFocused();
});

test("HOME-07: the h1 is visible in the first frame", async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const heading = document.querySelector("h1");
      if (!heading) return;
      Object.assign(window, {
        __heroFirstFrame: {
          opacity: getComputedStyle(heading).opacity,
          inReveal: heading.closest("[data-reveal]") !== null,
        },
      });
    });
  });
  await page.goto("/");
  const firstFrame = await page.evaluate(
    () => (window as unknown as { __heroFirstFrame: { opacity: string; inReveal: boolean } }).__heroFirstFrame,
  );
  expect(firstFrame.opacity).toBe("1");
  expect(firstFrame.inReveal).toBe(false);
  expect(await page.locator("h1").getAttribute("class")).not.toMatch(/reveal|animate/);
});

test("HOME-09: hero buttons stack at 390 x 844 and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const aboutBox = await page.getByRole("link", { name: "About Me", exact: true }).boundingBox();
  const projectsBox = await page.getByRole("link", { name: "View Projects", exact: true }).boundingBox();
  if (!aboutBox || !projectsBox) throw new Error("hero links not found");
  expect(aboutBox.y + aboutBox.height).toBeLessThanOrEqual(projectsBox.y);
  expect(aboutBox.x).toBe(projectsBox.x);
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
  expect(noOverflow).toBe(true);
});

test("HOME-02: tagline is 16/24 muted", async ({ page }) => {
  await page.goto("/");
  const styles = await page.evaluate(() => {
    const read = (selector: string) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return [style.fontSize, style.lineHeight, style.color, style.backgroundColor].join("|");
    };
    return {
      tagline: read("h1 + p"),
    };
  });
  expect(styles.tagline).toBe("16px|24px|rgb(133, 139, 152)|rgba(0, 0, 0, 0)");
});

test("home: CTA button variants use the design-system colours", async ({ page }) => {
  await page.goto("/");
  const styles = await page.evaluate(() => {
    const read = (selector: string) => {
      const style = getComputedStyle(document.querySelector(selector)!);
      return [style.fontSize, style.lineHeight, style.color, style.backgroundColor].join("|");
    };
    return {
      primary: read('main a[href="/about"]'),
      secondary: read('main a[href="/projects"]'),
    };
  });
  expect(styles.primary).toBe("16px|24px|rgb(23, 23, 37)|rgb(85, 242, 132)");
  expect(styles.secondary).toBe("16px|24px|rgb(255, 255, 255)|rgb(30, 30, 46)");
});

test("HOME-04: Latest Project card", async ({ page }) => {
  await page.goto("/");
  const region = page.getByRole("region", { name: "Latest Project" });
  await expect(region.getByRole("heading", { level: 2, name: "Latest Project" })).toBeVisible();
  const card = region.getByRole("article");
  const cover = card.getByRole("img");
  await expect(cover).toHaveAttribute("alt", /\S/);
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(card.getByRole("heading", { level: 3, name: "Portfolio" })).toBeVisible();
  await expect(card.locator("p").first()).not.toBeEmpty();
  const chipCount = await card.getByRole("listitem").count();
  expect(chipCount).toBeGreaterThanOrEqual(1);
  expect(chipCount).toBeLessThanOrEqual(3);
  await expect(card.getByRole("link", { name: "View Project" })).toHaveAttribute("href", "/projects/portfolio");

  const order = await region.evaluate((section) => {
    const position = (selector: string) => {
      const found = section.querySelector(selector);
      return found ? Array.from(section.querySelectorAll("*")).indexOf(found) : -1;
    };
    return ["h2", "article img", "h3", "article ul", "article p", "article a"].map(position);
  });
  expect(order).toEqual([...order].sort((first, second) => first - second));
  expect(order).not.toContain(-1);
});

test("HOME-06: Featured Skills shows the 3 featured skills in order", async ({ page }) => {
  expect(expectedFeaturedSkills).toHaveLength(3);
  await page.goto("/");
  const region = page.getByRole("region", { name: "Featured Skills" });
  await expect(region.getByRole("heading", { level: 2, name: "Featured Skills" })).toBeAttached();
  const items = region.getByRole("listitem");
  await expect(items).toHaveCount(3);
  for (const [index, skill] of expectedFeaturedSkills.entries()) {
    const item = items.nth(index);
    await expect(item.getByRole("heading", { level: 3 })).toHaveText(skill.name);
    await expect(item.getByText(categoryLabel(skill.category), { exact: true })).toHaveCount(1);
    await expect(item.locator("p")).toHaveText(skill.description);
    const icons = await item.locator("svg, img").evaluateAll((elements) =>
      elements.map((element) => ({
        ariaHidden: element.getAttribute("aria-hidden"),
        alt: element.getAttribute("alt"),
      })),
    );
    expect(icons.length).toBeGreaterThanOrEqual(1);
    for (const icon of icons) expect(icon.ariaHidden === "true" || icon.alt === "").toBe(true);
  }
  await expect(region.getByRole("img")).toHaveCount(0);

  // The h2 comes before the list.
  const headingBeforeList = await region.evaluate((section) => {
    const heading = section.querySelector("h2");
    const list = section.querySelector("ul");
    return Boolean(heading && list && heading.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(headingBeforeList).toBe(true);
});

test("HOME-08: skills grid columns", async ({ page }) => {
  const cardTops = async (viewport: { width: number; height: number }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    return page
      .getByRole("region", { name: "Featured Skills" })
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => (item as HTMLElement).offsetTop));
  };

  const desktop = await cardTops({ width: 1440, height: 900 });
  expect(desktop).toHaveLength(3);
  expect(new Set(desktop).size).toBe(1);

  const tablet = await cardTops({ width: 768, height: 1024 });
  expect(tablet).toHaveLength(3);
  expect(tablet[0]).toBe(tablet[1]);
  expect(tablet[2]).toBeGreaterThan(tablet[1]);

  const mobile = await cardTops({ width: 390, height: 844 });
  expect(mobile).toHaveLength(3);
  expect(mobile[0]).toBeLessThan(mobile[1]);
  expect(mobile[1]).toBeLessThan(mobile[2]);
});

// The helper reveals every below-fold section and waits for opacity 1 before auditing, so no `prepare` is needed.
test("HOME-10: no axe violations at 1440 × 900 and 390 × 844", async ({ page }) => {
  await expectNoAxeViolations(page, "/");
});

// home.md Behavior: keeps the reveal checks in SHELL-15/20/22 from passing vacuously.
test("HOME: / has at least 2 reveal sections", async ({ page }) => {
  await page.goto("/");
  expect(await page.locator("[data-reveal]").count()).toBeGreaterThanOrEqual(2);
});
