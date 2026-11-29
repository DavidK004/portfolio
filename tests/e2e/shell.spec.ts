import { expect, test } from "@playwright/test";
import { SHELL_PAGES } from "./support/pages";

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
