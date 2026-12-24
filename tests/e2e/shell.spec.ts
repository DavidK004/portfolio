import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { AXE_VIEWPORTS, expectNoAxeViolations } from "./support/axe";
import { INDEXABLE_PAGES, SHELL_PAGES } from "./support/pages";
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
    // The sidebar and the drawer each render the nav, so check both copies separately.
    for (const container of ["#site-sidebar", "#site-drawer"]) {
      const current = page.locator(`${container} nav[aria-label="Main"] [aria-current="page"]`);
      if (shellPage.currentNav === null) {
        await expect(current).toHaveCount(0);
      } else {
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText(shellPage.currentNav);
      }
    }
  });

  test(`SHELL-18: title on ${shellPage.path}`, async ({ page }) => {
    await page.goto(shellPage.path);
    await expect(page).toHaveTitle(shellPage.title);
  });
}

test("SHELL-18: every registry title has the expected shape", () => {
  for (const { path, title } of SHELL_PAGES) {
    if (path === "/") expect(title).toBe("David Katrinka · Junior Frontend Developer");
    else expect(title).toMatch(/^.+ · David Katrinka$/);
  }
});

test("SHELL-18: page titles are unique", () => {
  const titles = INDEXABLE_PAGES.map(({ title }) => title);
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

test("SHELL-07: Esc dismisses a rail tooltip", async ({ page }) => {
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

test("SHELL-07: Esc dismisses a hover-only rail tooltip", async ({ page }) => {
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

test("SHELL-07: a rail tooltip stays while the pointer moves onto it", async ({ page }) => {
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

  test(`SHELL-14: focused elements aren't hidden under the sticky top bar on ${shellPage.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(shellPage.path);
    await page.evaluate(() => {
      const main = document.querySelector("main")!;
      const spacer = document.createElement("div");
      spacer.style.height = "3000px";
      const target = document.createElement("a");
      target.id = "far-target";
      target.href = "#far-target";
      target.textContent = "Far target";
      const trailer = document.createElement("div");
      trailer.style.height = "3000px";
      main.append(spacer, target, trailer);
    });
    await page.evaluate(() => {
      location.hash = "#far-target";
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    const top = await page.evaluate(() => document.getElementById("far-target")!.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(64);
    await page.evaluate(() => document.getElementById("far-target")!.focus());
    const focusedTop = await page.evaluate(() => document.getElementById("far-target")!.getBoundingClientRect().top);
    expect(focusedTop).toBeGreaterThanOrEqual(64);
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

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
// A point on the backdrop: right of the min(320px, 85vw) panel at 390 px.
const BACKDROP_POINT = { x: 370, y: 400 };

function menuButton(page: Page) {
  // By attribute, not role: while the modal is open the button is inert.
  return page.locator('header button[aria-controls="site-drawer"]');
}

function drawerIsOpen(page: Page) {
  return page.locator("#site-drawer").evaluate((dialog: HTMLDialogElement) => dialog.open);
}

// The invoker command can open the dialog before hydration, but aria-expanded and the focus wrap need React,
// so retry until the button reports the open state. A retry only clicks while the drawer is still closed.
async function openDrawer(page: Page) {
  await expect(async () => {
    if (!(await drawerIsOpen(page))) await menuButton(page).click({ timeout: 1000 });
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
}

async function expectDrawerClosed(page: Page) {
  await expect(page.locator("#site-drawer")).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
}

function activeIsInsideDrawer(page: Page) {
  return page.evaluate(() => document.getElementById("site-drawer")!.contains(document.activeElement));
}

async function addTallContent(page: Page) {
  await page.evaluate(() => {
    const filler = document.createElement("div");
    filler.style.height = "4000px";
    document.querySelector("main")!.append(filler);
  });
}

function scrollPosition(page: Page) {
  return page.evaluate(() => window.scrollY);
}

// After a control scroll, wait out smooth scrolling and touch fling momentum, then return to the top.
async function settleAndScrollToTop(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let previous = -1;
        const check = () => {
          if (window.scrollY === previous) resolve();
          else {
            previous = window.scrollY;
            setTimeout(check, 150);
          }
        };
        check();
      }),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await scrollPosition(page)).toBe(0);
}

test.describe("top bar and drawer", () => {
  test.use({ viewport: MOBILE });

  test("SHELL-08: the top bar shows the name and a menu button wired to the drawer", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#site-sidebar")).toBeHidden();
    const banner = page.getByRole("banner");
    await expect(banner.getByText("David Katrinka")).toBeVisible();
    const openMenu = banner.getByRole("button", { name: "Open menu" });
    await expect(openMenu).toBeVisible();
    await expect(openMenu).toHaveAttribute("aria-expanded", "false");
    await expect(openMenu).toHaveAttribute("aria-controls", "site-drawer");
    expect(await page.locator("#site-drawer").evaluate((element) => element.tagName)).toBe("DIALOG");
  });

  test("SHELL-09: the drawer opens as a modal with the nav, focuses the first link and traps Tab", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog.getByRole("link")).toHaveCount(NAV_LINKS.length);
    await expect(dialog.getByRole("link", { name: "Home" })).toBeFocused();
    for (let press = 0; press < 10; press += 1) {
      await page.keyboard.press("Tab");
      expect(await activeIsInsideDrawer(page), `after Tab ${press + 1}`).toBe(true);
    }
  });

  test("SHELL-09: Shift+Tab from the first drawer link wraps inside", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog.getByRole("link", { name: "Home" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Close menu" })).toBeFocused();
  });

  test("SHELL-10: Esc closes the drawer and returns focus", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    await page.keyboard.press("Escape");
    await expectDrawerClosed(page);
  });

  test("SHELL-10: focus returns to the menu button without Element.checkVisibility (Safari < 17.4)", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Element.prototype, "checkVisibility");
    });
    // The native dialog restores focus by itself, so the visible symptom is only the uncaught TypeError.
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/");
    await openDrawer(page);
    await page.keyboard.press("Escape");
    await expectDrawerClosed(page);
    expect(pageErrors).toEqual([]);
  });

  test("SHELL-10: the close button closes the drawer and returns focus", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    await page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Close menu" }).click();
    await expectDrawerClosed(page);
  });

  test("SHELL-10: a backdrop click closes the drawer and returns focus", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    await page.mouse.click(BACKDROP_POINT.x, BACKDROP_POINT.y);
    await expectDrawerClosed(page);
  });

  test("SHELL-10: choosing a nav link navigates and closes the drawer", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Home" }).click();
    await expect(page.locator("#site-drawer")).toBeHidden();
    await expect(page).toHaveURL("/");

    const otherNavPages = SHELL_PAGES.filter(
      (shellPage) => shellPage.path !== "/" && NAV_LINKS.some(({ href }) => href === shellPage.path),
    );
    for (const shellPage of otherNavPages) {
      await page.goto("/");
      await openDrawer(page);
      const { name } = NAV_LINKS.find(({ href }) => href === shellPage.path)!;
      await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name }).click();
      await expect(page).toHaveURL(shellPage.path);
      await expect(page.locator("#site-drawer")).toBeHidden();
    }
  });

  test("SHELL-11: the document doesn't scroll on wheel input while the drawer is open", async ({ page }) => {
    await page.goto("/");
    await addTallContent(page);
    await page.mouse.move(BACKDROP_POINT.x, BACKDROP_POINT.y);
    // Control: the page does scroll while the drawer is closed.
    await page.mouse.wheel(0, 800);
    await expect.poll(() => scrollPosition(page)).toBeGreaterThan(0);
    await settleAndScrollToTop(page);

    await openDrawer(page);
    await page.mouse.move(BACKDROP_POINT.x, BACKDROP_POINT.y);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(500);
    expect(await scrollPosition(page)).toBe(0);
  });

  test("SHELL-11: the document doesn't scroll on touch input while the drawer is open", async ({ browser }) => {
    const context: BrowserContext = await browser.newContext({ viewport: MOBILE, hasTouch: true, isMobile: true });
    try {
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      // Raw touch events: in this headless Chromium, synthesizeScrollGesture with gestureSourceType "touch" never scrolls,
      // even with the drawer closed, so it couldn't tell a lock from a no-op.
      const swipeUp = async () => {
        const start = { x: BACKDROP_POINT.x, y: 700 };
        await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
        for (let step = 1; step <= 20; step += 1) {
          await session.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: start.x, y: start.y - step * 30 }],
          });
        }
        await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      await page.goto("/");
      await addTallContent(page);
      // Control: the same swipe scrolls while the drawer is closed.
      await swipeUp();
      await expect.poll(() => scrollPosition(page)).toBeGreaterThan(0);
      await settleAndScrollToTop(page);

      await openDrawer(page);
      await swipeUp();
      await page.waitForTimeout(500);
      expect(await scrollPosition(page)).toBe(0);
    } finally {
      await context.close();
    }
  });

  test("SHELL-10: crossing 1024 px closes the drawer", async ({ page }) => {
    await page.goto("/");
    await openDrawer(page);
    await page.setViewportSize(DESKTOP);
    await expect(page.locator("#site-drawer")).not.toHaveAttribute("open");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
    // The menu button is hidden now, so focus moves to the sidebar's current link rather than <body>.
    await expect(page.locator('#site-sidebar [aria-current="page"]')).toBeFocused();
    await page.locator("#site-sidebar").getByRole("link", { name: "Home" }).click({ timeout: 2000 });
    await expect(page).toHaveURL("/");
  });

  for (const shellPage of SHELL_PAGES) {
    test(`SHELL-09: no axe violations with the drawer open on ${shellPage.path}`, async ({ page }) => {
      await expectNoAxeViolations(page, shellPage.path, async (auditedPage) => {
        if (auditedPage.viewportSize()!.width < 1024) await openDrawer(auditedPage);
      });
    });
  }
});

for (const shellPage of SHELL_PAGES) {
  test(`SHELL-05: no axe violations in the collapsed rail on ${shellPage.path}`, async ({ page }) => {
    await expectNoAxeViolations(page, shellPage.path, async (auditedPage) => {
      if (auditedPage.viewportSize()!.width >= 1024) await collapseSidebar(auditedPage);
    });
  });
}

type TargetSize = { label: string; width: number; height: number };

// Every visible link and button in `scope`. Elements ≤ 1 px wide are the visually hidden skip link (or not rendered).
// Inline links inside MDX prose are left out too: WCAG 2.5.8's Inline exception covers targets in a sentence, whose
// size is set by the line height of the surrounding text.
function targetSizes(scope: Locator): Promise<TargetSize[]> {
  return scope.locator("a, button").evaluateAll((elements) =>
    elements
      .map((element) => {
        const box = element.getBoundingClientRect();
        return {
          label: element.outerHTML.slice(0, 80),
          width: box.width,
          height: box.height,
          inlineInProse: getComputedStyle(element).display === "inline" && element.closest("[data-prose]") !== null,
        };
      })
      .filter(({ width, inlineInProse }) => width > 1 && !inlineInProse),
  );
}

function expectAtLeast(targets: TargetSize[], minimum: number) {
  for (const { label, width, height } of targets) {
    expect(width, label).toBeGreaterThanOrEqual(minimum);
    expect(height, label).toBeGreaterThanOrEqual(minimum);
  }
}

for (const shellPage of SHELL_PAGES) {
  test(`SHELL-21: target sizes on ${shellPage.path}`, async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto(shellPage.path);
    const bannerTargets = await targetSizes(page.getByRole("banner"));
    expect(bannerTargets.length).toBeGreaterThan(0);
    expectAtLeast(bannerTargets, 44);
    expectAtLeast(await targetSizes(page.getByRole("main")), 24);
    expectAtLeast(await targetSizes(page.getByRole("contentinfo")), 24);

    await openDrawer(page);
    const drawerTargets = await targetSizes(page.getByRole("dialog", { name: "Menu" }));
    expect(drawerTargets.length).toBe(NAV_LINKS.length + 1);
    expectAtLeast(drawerTargets, 44);

    await page.keyboard.press("Escape");
    await page.setViewportSize(DESKTOP);
    const sidebarTargets = await targetSizes(page.locator("#site-sidebar"));
    expect(sidebarTargets.length).toBeGreaterThan(0);
    expectAtLeast(sidebarTargets, 24);
  });
}

// SHELL-15 / -16 / -17 / -20: motion, reflow, text spacing and no-JS.
function maxDurationSeconds(page: Page) {
  return page.evaluate(() => {
    const toSeconds = (value: string) =>
      Math.max(
        ...value.split(",").map((part) => (part.trim().endsWith("ms") ? parseFloat(part) / 1000 : parseFloat(part))),
      );
    let max = 0;
    for (const element of document.querySelectorAll("*")) {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        max = Math.max(max, toSeconds(style.transitionDuration), toSeconds(style.animationDuration));
      }
    }
    return max;
  });
}

function revealStates(page: Page) {
  return page.locator("[data-reveal]").evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return { opacity: style.opacity, translate: style.translate };
    }),
  );
}

for (const shellPage of SHELL_PAGES) {
  for (const viewport of [DESKTOP, MOBILE]) {
    test(`SHELL-15: reduced motion at ${viewport.width} on ${shellPage.path}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize(viewport);
      await page.goto(shellPage.path);
      if (viewport.width < 1024) await openDrawer(page);
      expect(await maxDurationSeconds(page)).toBeLessThanOrEqual(0.01);
      for (const state of await revealStates(page)) {
        expect(state.opacity).toBe("1");
        expect(state.translate).toBe("none");
      }
    });
  }

  test(`SHELL-16: no horizontal scroll at 320 px on ${shellPage.path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(shellPage.path);
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await openDrawer(page);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });

  for (const viewport of [DESKTOP, MOBILE]) {
    test(`SHELL-17: text spacing at ${viewport.width} on ${shellPage.path}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(shellPage.path);
      await page.addStyleTag({
        content:
          "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }",
      });
      const clipped = await page.evaluate(() => {
        const found: string[] = [];
        const scopes = document.querySelectorAll("nav, header, footer, main, [role='banner'], [role='contentinfo']");
        for (const scope of scopes) {
          for (const element of [scope, ...scope.querySelectorAll("*")]) {
            if (element.closest(".sr-only") || element.closest("[data-nav-label]")) continue;
            const style = getComputedStyle(element);
            const clips = ["hidden", "clip"].some((value) => style.overflowX === value || style.overflowY === value);
            if (!clips || element.clientWidth <= 1 || element.clientHeight <= 1) continue;
            if (element.scrollHeight > element.clientHeight + 1) found.push(element.outerHTML.slice(0, 100));
          }
        }
        return found;
      });
      expect(clipped).toEqual([]);
    });
  }

  test(`SHELL-20: no-JS on ${shellPage.path}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: DESKTOP, javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(shellPage.path);
      await expect(page.locator("html")).not.toHaveAttribute("data-js", /.*/);
      for (const state of await revealStates(page)) expect(state.opacity).toBe("1");
      await expect(page.getByRole("button", { name: /sidebar/ })).toBeHidden();

      const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");
      const hrefs = await links.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
      expect(hrefs).toEqual(NAV_LINKS.map(({ href }) => href));

      for (const { href } of NAV_LINKS) {
        if (!SHELL_PAGES.some((candidate) => candidate.path === href)) continue;
        await page.goto(shellPage.path);
        await page.locator(`#site-sidebar a[href="${href}"]`).click();
        await expect(page).toHaveURL(href);
      }

      await page.setViewportSize(MOBILE);
      await page.goto(shellPage.path);
      await page.getByRole("button", { name: "Open menu" }).click();
      const dialog = page.getByRole("dialog", { name: "Menu" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("link")).toHaveCount(NAV_LINKS.length);
      for (const link of await dialog.getByRole("link").all()) await expect(link).toBeVisible();
    } finally {
      await context.close();
    }
  });
}

// SHELL-22 (D-46): a section on screen at mount is never hidden, and one that can't reach the trigger line still shows.
type RevealRecord = { target: Node; value: string | null };

for (const viewport of AXE_VIEWPORTS) {
  test(`SHELL-22: reveal sections in the first viewport are never hidden on / at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const history: RevealRecord[] = [];
      (window as unknown as { __revealHistory: RevealRecord[] }).__revealHistory = history;
      new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          history.push({ target: mutation.target, value: mutation.oldValue });
          history.push({ target: mutation.target, value: (mutation.target as Element).getAttribute("data-reveal") });
        }
      }).observe(document, { subtree: true, attributeFilter: ["data-reveal"], attributeOldValue: true });
    });
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const inView = await page.evaluate(() => {
      const history = (window as unknown as { __revealHistory: RevealRecord[] }).__revealHistory;
      return [...document.querySelectorAll("[data-reveal]")]
        .filter((element) => element.getBoundingClientRect().top < window.innerHeight)
        .map((element) => ({
          values: history.filter((record) => record.target === element).map((record) => record.value),
          current: element.getAttribute("data-reveal"),
          opacity: getComputedStyle(element).opacity,
        }));
    });
    expect(inView.length).toBeGreaterThanOrEqual(1);
    for (const section of inView) {
      expect(section.values).not.toContain("hidden");
      // Mounted and revealed, not stuck in "pending" (which would pass the "never hidden" check vacuously).
      expect(section.current).toBe("revealed");
      expect(section.opacity).toBe("1");
    }
  });
}

test("SHELL-22: the last reveal section of a short page on a tall viewport is shown once fully visible", async ({
  page,
}) => {
  // Geometry: bottom-align the content in a main that is taller than the viewport by the last section plus the space
  // below it plus 50 px, so the section starts 50 px below the fold and the page barely scrolls. At max scroll the
  // section's top is innerHeight − footer − section − padding (footer: everything below main, margins included;
  // padding: the space between the section and main's bottom). It stays below the 85% trigger line whenever
  // footer + section + padding < 15% of the viewport, so the viewport height is derived from a measuring load.
  const MARGIN = 40;
  const BELOW_FOLD = 50;
  const TRIGGER_FRACTION = 0.15;

  // Measuring load at the same width. Reduced motion, so the hidden state's 12 px translate doesn't skew the boxes.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const measured = await page.evaluate(() => {
    const main = document.querySelector("main");
    const sections = document.querySelectorAll("[data-reveal]");
    const section = sections[sections.length - 1];
    if (!main || !section) throw new Error("main or a reveal section is missing");
    const mainBox = main.getBoundingClientRect();
    const sectionBox = section.getBoundingClientRect();
    return {
      footer: document.documentElement.scrollHeight - (mainBox.bottom + window.scrollY),
      section: sectionBox.height,
      padding: mainBox.bottom - sectionBox.bottom,
    };
  });
  expect(measured.footer).toBeGreaterThan(0);
  expect(measured.section).toBeGreaterThan(0);
  expect(measured.padding).toBeGreaterThanOrEqual(0);
  const viewportHeight = Math.ceil((measured.footer + measured.section + measured.padding + MARGIN) / TRIGGER_FRACTION);
  const extraHeight = Math.ceil(measured.section + measured.padding + BELOW_FOLD);
  test.info().annotations.push({
    type: "geometry",
    description: JSON.stringify({ ...measured, viewportHeight, extraHeight }),
  });

  await page.route("/", async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      "</head>",
      `<style>main{display:flex;flex-direction:column;justify-content:flex-end;min-height:calc(100dvh + ${extraHeight}px)}</style></head>`,
    );
    await route.fulfill({ response, body });
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: viewportHeight });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const lastSection = page.locator("[data-reveal]").last();
  const geometry = () =>
    lastSection.evaluate((element) => ({
      top: element.getBoundingClientRect().top,
      bottom: element.getBoundingClientRect().bottom,
      innerHeight: window.innerHeight,
    }));

  // Preconditions, so a layout change fails loudly instead of passing vacuously.
  await expect(lastSection).toBeAttached();
  const atLoad = await geometry();
  expect(atLoad.innerHeight).toBe(viewportHeight);
  expect(atLoad.top).toBeGreaterThan(atLoad.innerHeight);
  await expect(lastSection).toHaveAttribute("data-reveal", "hidden");

  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  const atBottom = await geometry();
  // Still below the trigger line at max scroll, so only the fully-visible fallback can reveal it.
  expect(atBottom.top).toBeGreaterThan(atBottom.innerHeight * (1 - TRIGGER_FRACTION));
  expect(atBottom.bottom).toBeLessThanOrEqual(atBottom.innerHeight);

  await expect(lastSection).toHaveAttribute("data-reveal", "revealed");
  await expect.poll(() => lastSection.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
});
