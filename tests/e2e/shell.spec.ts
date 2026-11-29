import { expect, test, type Locator, type Page } from "@playwright/test";
import { SHELL_PAGES } from "./support/pages";
import { profile } from "../../content/profile";

const NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Projects", href: "/projects" },
  { name: "About me", href: "/about" },
  { name: "Contact", href: "/contact" },
];

for (const shellPage of SHELL_PAGES) {
  test(`SHELL-03: sidebar shows the avatar, name and nav links on ${shellPage.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(shellPage.path);

    const sidebar = page.locator("#site-sidebar");
    await expect(sidebar).toBeVisible();
    // The avatar is decorative (alt=""), so it has no img role; check it's there and actually loaded.
    const avatar = sidebar.locator("img");
    await expect(avatar).toBeVisible();
    await expect
      .poll(() => avatar.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0))
      .toBe(true);
    await expect(sidebar.getByText("David Katrinka")).toBeVisible();

    const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");
    await expect(links).toHaveCount(NAV_LINKS.length);
    for (const [index, { name }] of NAV_LINKS.entries()) {
      await expect(links.nth(index)).toHaveAccessibleName(name);
    }
    const hrefs = await links.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
    expect(hrefs).toEqual(NAV_LINKS.map(({ href }) => href));
  });

  test(`SHELL-04: the current nav item on ${shellPage.path}`, async ({ page }) => {
    await page.goto(shellPage.path);
    const current = page.locator('nav[aria-label="Main"] [aria-current="page"]');
    if (shellPage.currentNav === null) {
      await expect(current).toHaveCount(0);
    } else {
      await expect(current).toHaveCount(1);
      await expect(current).toHaveText(shellPage.currentNav);
    }
  });

  test(`SHELL-18: title on ${shellPage.path}`, async ({ page }) => {
    await page.goto(shellPage.path);
    await expect(page).toHaveTitle(shellPage.title);
  });
}

test("SHELL-18: page titles are unique", () => {
  const titles = SHELL_PAGES.map(({ title }) => title);
  expect(new Set(titles).size).toBe(titles.length);
});

// The button is visible before React attaches its handler, so retry until the click took effect.
// Each attempt re-locates by the "Collapse sidebar" name, so a retry never toggles the state back.
async function collapseSidebar(page: Page) {
  await expect(async () => {
    const collapse = page.getByRole("button", { name: "Collapse sidebar" });
    if (await collapse.count()) await collapse.click({ timeout: 1000 });
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible({ timeout: 1000 });
  }).toPass();
}

function labelWidth(link: Locator) {
  return link.locator("[data-nav-label]").evaluate((element) => element.getBoundingClientRect().width);
}

test("SHELL-05: the collapse button toggles the 72 px rail and keeps the link names", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const sidebar = page.locator("#site-sidebar");

  const collapse = page.getByRole("button", { name: "Collapse sidebar" });
  await expect(collapse).toHaveAttribute("aria-expanded", "true");
  await expect(collapse).toHaveAttribute("aria-controls", "site-sidebar");
  await collapseSidebar(page);

  const expand = page.getByRole("button", { name: "Expand sidebar" });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => sidebar.evaluate((element) => element.getBoundingClientRect().width)).toBe(72);

  const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");
  for (const [index, { name }] of NAV_LINKS.entries()) {
    await expect(links.nth(index)).toHaveAccessibleName(name);
  }
});

test("SHELL-06: the collapsed state is already on <html> at DOMContentLoaded", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { sidebarAtLoad?: string }).sidebarAtLoad = document.documentElement.dataset.sidebar;
    });
  });
  const sidebarAtLoad = () => page.evaluate(() => (window as unknown as { sidebarAtLoad?: string }).sidebarAtLoad);

  await page.goto("/");
  await collapseSidebar(page);
  await page.reload();
  expect(await sidebarAtLoad()).toBe("collapsed");

  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
  await page.reload();
  expect(await sidebarAtLoad()).toBeUndefined();
});

test("SHELL-07: rail links show their label as a tooltip on hover and keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await collapseSidebar(page);

  const links = page.locator("#site-sidebar [data-nav-link]");
  const count = await links.count();
  expect(count).toBe(NAV_LINKS.length);

  async function expectTooltipShown(link: Locator) {
    await expect.poll(() => labelWidth(link)).toBeGreaterThan(20);
    const box = await link.locator("[data-nav-label]").boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
  }

  for (let index = 0; index < count; index += 1) {
    await page.mouse.move(700, 450);
    await expect.poll(() => labelWidth(links.nth(index))).toBeLessThanOrEqual(1);
    await links.nth(index).hover();
    await expectTooltipShown(links.nth(index));
  }

  await page.mouse.move(700, 450);
  // Start from the skip link, the first focusable element, so Tab order is deterministic.
  await page.getByRole("link", { name: "Skip to content" }).focus();
  for (let index = 0; index < count; index += 1) {
    expect(await labelWidth(links.nth(index))).toBeLessThanOrEqual(1);
    await page.keyboard.press("Tab");
    // Tab until this link is focused (the collapse button comes first in DOM order, after the skip link).
    for (let guard = 0; guard < 5; guard += 1) {
      if (await links.nth(index).evaluate((element) => element === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await expect(links.nth(index)).toBeFocused();
    await expectTooltipShown(links.nth(index));
  }
});

test("Review Focus: Esc dismisses a rail tooltip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await collapseSidebar(page);

  const projects = page.locator('#site-sidebar [data-nav-link][href="/projects"]');
  const about = page.locator('#site-sidebar [data-nav-link][href="/about"]');
  await page.mouse.move(700, 450);
  await projects.focus();
  await page.keyboard.press("Tab"); // ensure keyboard modality, then come back
  await page.keyboard.press("Shift+Tab");
  await expect(projects).toBeFocused();
  await expect.poll(() => labelWidth(projects)).toBeGreaterThan(20);

  await page.keyboard.press("Escape");
  await expect.poll(() => labelWidth(projects)).toBeLessThanOrEqual(1);
  await expect(projects).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(about).toBeFocused();
  await expect.poll(() => labelWidth(about)).toBeGreaterThan(20);
});

test("Review Focus: Esc dismisses a hover-only rail tooltip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await collapseSidebar(page);

  const projects = page.locator('#site-sidebar [data-nav-link][href="/projects"]');
  await projects.hover();
  await expect.poll(() => labelWidth(projects)).toBeGreaterThan(20);
  await expect(projects).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect.poll(() => labelWidth(projects)).toBeLessThanOrEqual(1);
});

test("Review Focus: a rail tooltip stays while the pointer moves onto it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await collapseSidebar(page);

  const projects = page.locator('#site-sidebar [data-nav-link][href="/projects"]');
  await projects.hover();
  const label = projects.locator("[data-nav-label]");
  await expect.poll(() => labelWidth(projects)).toBeGreaterThan(20);
  const box = (await label.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  await expect.poll(() => labelWidth(projects)).toBeGreaterThan(20);
});

for (const shellPage of SHELL_PAGES) {
  test(`SHELL-01: landmarks and language on ${shellPage.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(shellPage.path);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });

  test(`SHELL-02: skip link on ${shellPage.path}`, async ({ page }) => {
    await page.goto(shellPage.path);
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    const box = await skipLink.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(1);
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test(`SHELL-13: external links on ${shellPage.path}`, async ({ page }) => {
    await page.goto(shellPage.path);
    const external = page.locator('a[href^="https:"]');
    expect(await external.count()).toBeGreaterThan(0);
    for (const link of await external.all()) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
      await expect(link).toHaveAttribute("rel", /noreferrer/);
      await expect(link).toHaveAccessibleName(/\(opens in new tab\)$/);
    }
    for (const link of await page.locator('a[href^="mailto:"]').all()) {
      await expect(link).not.toHaveAttribute("target", /.*/);
    }
  });

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    test(`SHELL-14: focus ring at ${viewport.width} on ${shellPage.path}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(shellPage.path);
      const skipLink = page.getByRole("link", { name: "Skip to content" });
      let sawSkipLink = false;
      for (let press = 0; press < 60; press += 1) {
        await page.keyboard.press("Tab");
        const state = await page.evaluate(() => {
          const active = document.activeElement;
          if (!active || active === document.body) return null;
          const style = getComputedStyle(active);
          return {
            skip: active.matches('a[href="#main-content"]'),
            label: active.outerHTML.slice(0, 80),
            outlineStyle: style.outlineStyle,
            outlineColor: style.outlineColor,
          };
        });
        if (!state) continue;
        if (state.skip) {
          if (sawSkipLink) break;
          sawSkipLink = true;
        }
        expect(state.outlineStyle, state.label).not.toBe("none");
        expect(state.outlineColor, state.label).toBe("rgb(85, 242, 132)");
      }
      expect(sawSkipLink).toBe(true);
      await expect(skipLink).toBeAttached();
    });
  }
}

test("SHELL-12: footer content and links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const text of [
    "David Katrinka",
    "Junior Frontend Developer",
    "Find me on",
    "Built using",
    "Next.js, TypeScript & Tailwind CSS",
  ]) {
    await expect(footer).toContainText(text);
  }
  await expect(footer.getByRole("link", { name: /^GitHub/ })).toHaveAttribute("href", profile.socials.github);
  await expect(footer.getByRole("link", { name: /^LinkedIn/ })).toHaveAttribute("href", profile.socials.linkedin);
  await expect(footer.getByRole("link", { name: /^Telegram/ })).toHaveAttribute("href", profile.socials.telegram);
  await expect(footer.getByRole("link", { name: "Email" })).toHaveAttribute("href", `mailto:${profile.email}`);
});
