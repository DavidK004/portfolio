import { expect, test, type Locator, type Page } from "@playwright/test";
import { education } from "../../content/education";
import { experience } from "../../content/experience";
import { profile } from "../../content/profile";
import { skillCategories, skills } from "../../content/skills";
import { formatMonthRange, formatYearRange } from "../../src/lib/content/format";
import { nonEmptyCategories, skillsInCategory, sortExperience } from "../../src/lib/content/select";
import { AXE_VIEWPORTS, expectNoAxeViolations } from "./support/axe";

const PATH = "/about";
const DESKTOP = { width: 1440, height: 900 };
const TABLET = { width: 768, height: 1024 };
const MOBILE = { width: 390, height: 844 };

const categories = nonEmptyCategories(skillCategories, skills);
const skillNames = (categoryId: string) =>
  skillsInCategory(skills, skillCategories, categoryId).map(({ name }) => name);

/** Every <Reveal> mounts in the same hydration pass as the tabs and disclosures, so this waits for React. */
async function gotoHydrated(page: Page): Promise<void> {
  await page.goto(PATH);
  await page.waitForFunction(() => document.querySelector('[data-reveal="pending"]') === null);
}

function visiblePanel(page: Page): Locator {
  return page.locator('[role="tabpanel"]:visible');
}

function experienceButtons(page: Page): Locator {
  return page.getByRole("region", { name: "My Experience" }).getByRole("button");
}

async function controlledElement(page: Page, button: Locator): Promise<Locator> {
  const id = await button.getAttribute("aria-controls");
  if (!id) throw new Error("toggle has no aria-controls");
  return page.locator(`[id="${id}"]`);
}

async function box(locator: Locator) {
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error("element has no box");
  return bounds;
}

test('ABOUT-01: h1 "About me" followed by the about paragraph', async ({ page }) => {
  await page.goto(PATH);
  const heading = page.locator("h1");
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText("About me");
  await expect(page.locator("h1 + p")).toHaveText(profile.about);
});

test("ABOUT-02: View CV opens the PDF in a new tab", async ({ page, request }) => {
  await page.goto(PATH);
  const link = page.getByRole("link", { name: "View CV (PDF, opens in new tab)", exact: true });
  await expect(link).toHaveAttribute("href", profile.cvPath);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link).toHaveAttribute("rel", /noreferrer/);
  await expect(link).toHaveAttribute("data-umami-event", "cv-open");
  const response = await request.get(profile.cvPath);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^application\/pdf/);
});

test("ABOUT-03: the portrait has its alt", async ({ page }) => {
  expect(profile.photo.alt.trim()).not.toBe("");
  await page.goto(PATH);
  await expect(page.getByRole("main").getByRole("img", { name: profile.photo.alt, exact: true })).toBeVisible();
});

test("ABOUT-04: exactly four contact links", async ({ page }) => {
  await page.goto(PATH);
  const links = page.getByRole("region", { name: "Contact me" }).getByRole("link");
  await expect(links).toHaveCount(4);
  const expected = [
    { name: /^GitHub/, href: profile.socials.github },
    { name: /^LinkedIn/, href: profile.socials.linkedin },
    { name: /^Telegram/, href: profile.socials.telegram },
    { name: /^Email$/, href: `mailto:${profile.email}` },
  ];
  for (const [index, { name, href }] of expected.entries()) {
    await expect(links.nth(index)).toHaveAccessibleName(name);
    await expect(links.nth(index)).toHaveAttribute("href", href);
  }
  await expect(links.nth(3)).not.toHaveAttribute("target", /.*/);
});

test("ABOUT-05: one tab per category; the visible panel lists that category's skills", async ({ page }) => {
  await gotoHydrated(page);
  await expect(page.getByRole("tablist")).toHaveCount(1);
  const tabs = page.getByRole("tab");
  await expect(tabs).toHaveText(categories.map(({ label }) => label));
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(visiblePanel(page)).toHaveCount(1);
  await expect(visiblePanel(page).locator("h4")).toHaveText(skillNames(categories[0].id));

  await tabs.nth(2).click();
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(visiblePanel(page)).toHaveCount(1);
  await expect(visiblePanel(page).locator("h4")).toHaveText(skillNames(categories[2].id));
});

for (const viewport of [DESKTOP, MOBILE]) {
  test(`ABOUT-06: arrow keys, Home and End move selection and focus at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await gotoHydrated(page);
    const tabs = page.getByRole("tab");
    const last = categories.length - 1;

    async function expectSelected(index: number): Promise<void> {
      await expect(tabs.nth(index)).toBeFocused();
      await expect(tabs.nth(index)).toHaveAttribute("aria-selected", "true");
      await expect(page.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
      await expect(tabs.nth(index)).toHaveAttribute("tabindex", "0");
    }

    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expectSelected(1);
    await page.keyboard.press("Home");
    await expectSelected(0);
    await page.keyboard.press("ArrowLeft");
    await expectSelected(last);
    // The last tab is off-screen at 390 px until focus scrolls it into the tab bar.
    const scroller = await box(page.getByRole("tablist").locator(".."));
    await expect
      .poll(async () => {
        const tab = await box(tabs.nth(last));
        return tab.x >= scroller.x - 1 && tab.x + tab.width <= scroller.x + scroller.width + 1;
      })
      .toBe(true);
    await page.keyboard.press("Home");
    await expectSelected(0);
    await page.keyboard.press("End");
    await expectSelected(last);

    // Step through every tab: the focused one must be inside the tab bar and clear of the 2 rem edge fades.
    await page.keyboard.press("Home");
    for (let index = 1; index <= last; index += 1) {
      await page.keyboard.press("ArrowRight");
      await expectSelected(index);
      await expect
        .poll(() =>
          tabs.nth(index).evaluate((tab) => {
            const scroller = tab.closest('[role="tablist"]')!.parentElement!;
            const fade = parseFloat(getComputedStyle(document.documentElement).fontSize) * 2;
            const outer = scroller.getBoundingClientRect();
            const inner = tab.getBoundingClientRect();
            const fadeStart = scroller.scrollLeft > 1 ? fade : 0;
            const fadeEnd = scroller.scrollWidth - scroller.scrollLeft - scroller.clientWidth > 1 ? fade : 0;
            return inner.left >= outer.left + fadeStart - 1 && inner.right <= outer.right - fadeEnd + 1;
          }),
        )
        .toBe(true);
    }
  });
}

test("ABOUT-07: without JS every category is visible under an h3", async ({ browser }) => {
  const context = await browser.newContext({ viewport: DESKTOP, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(PATH);
    await expect(page.getByRole("tablist")).toBeHidden();
    for (const category of categories) {
      const heading = page.getByRole("heading", { level: 3, name: category.label, exact: true });
      await expect(heading).toBeVisible();
      const panel = page.locator(`[id="skills-panel-${category.id}"]`);
      await expect(panel.locator("h4")).toHaveText(skillNames(category.id));
      for (const skillHeading of await panel.locator("h4").all()) await expect(skillHeading).toBeVisible();
    }
  } finally {
    await context.close();
  }
});

test("ABOUT-08: entries newest first; each toggle names employer, position and duration", async ({ page }) => {
  await page.goto(PATH);
  const buttons = experienceButtons(page);
  const sorted = sortExperience(experience);
  await expect(buttons).toHaveCount(sorted.length);
  for (const [index, entry] of sorted.entries()) {
    const name = (await buttons.nth(index).textContent()) ?? "";
    for (const part of [entry.employer, entry.position, formatMonthRange(entry.start, entry.end)]) {
      expect(name, `entry ${index}`).toContain(part);
    }
  }
});

test("ABOUT-09: Enter and Space toggle a disclosure; entries are independent", async ({ page }) => {
  await gotoHydrated(page);
  const [first, second] = [experienceButtons(page).nth(0), experienceButtons(page).nth(1)];
  const details = await controlledElement(page, first);
  await expect(first).toHaveAttribute("aria-expanded", "false");
  await expect(details).toBeHidden();

  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(details.getByRole("listitem").first()).toBeVisible();
  await expect(details.getByRole("list", { name: "Tech stack" })).toBeVisible();

  await page.keyboard.press("Space");
  await expect(first).toHaveAttribute("aria-expanded", "false");
  await expect(details).toBeHidden();

  await first.click();
  await second.click();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(second).toHaveAttribute("aria-expanded", "true");
  await expect(await controlledElement(page, second)).toBeVisible();
});

test("ABOUT-09: without JS every entry's details are visible and no chevron shows", async ({ browser }) => {
  const context = await browser.newContext({ viewport: DESKTOP, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(PATH);
    const buttons = experienceButtons(page);
    await expect(buttons).toHaveCount(experience.length);
    for (const button of await buttons.all()) {
      await expect(await controlledElement(page, button)).toBeVisible();
      await expect(button.locator("svg")).toBeHidden();
    }
  } finally {
    await context.close();
  }
});

test("ABOUT-10: the column header shows at 1440; fields stack at 390", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(PATH);
  const header = page.locator("[data-experience-header]");
  await expect(header).toBeVisible();
  await expect(header).toHaveAttribute("aria-hidden", "true");
  await expect(header).toHaveText(/Employer\s*Duration\s*Position/);
  for (const viewport of [DESKTOP, TABLET]) {
    await page.setViewportSize(viewport);
    const first = experienceButtons(page).first();
    for (const [label, field] of [
      ["Employer", "employer"],
      ["Duration", "duration"],
      ["Position", "position"],
    ] as const) {
      const column = await box(header.getByText(label, { exact: true }));
      const value = await box(first.locator(`[data-field="${field}"]`));
      expect(Math.abs(column.x - value.x), `${label} column at ${viewport.width}`).toBeLessThanOrEqual(1);
    }
  }

  await page.setViewportSize(MOBILE);
  await expect(header).toBeHidden();
  const first = experienceButtons(page).first();
  const employer = await box(first.locator('[data-field="employer"]'));
  const position = await box(first.locator('[data-field="position"]'));
  const duration = await box(first.locator('[data-field="duration"]'));
  expect(position.y).toBeGreaterThanOrEqual(employer.y + employer.height - 1);
  expect(duration.y).toBeGreaterThanOrEqual(position.y + position.height - 1);
});

test("ABOUT-11: the education card shows institution, field, years, description and logo alt", async ({ page }) => {
  await page.goto(PATH);
  const section = page.getByRole("region", { name: "My Education" });
  for (const entry of education) {
    await expect(section.getByRole("heading", { level: 3, name: entry.institution, exact: true })).toBeVisible();
    await expect(section.getByText(entry.field, { exact: true })).toBeVisible();
    await expect(
      section.getByText(`Duration: ${formatYearRange(entry.startYear, entry.endYear)}`, { exact: true }),
    ).toBeVisible();
    await expect(section.getByText(entry.description, { exact: true })).toBeVisible();
    await expect(section.getByRole("img", { name: entry.institution, exact: true })).toHaveAttribute(
      "alt",
      entry.institution,
    );
  }
});

for (const [viewport, columns] of [
  [DESKTOP, 3],
  [TABLET, 2],
  [MOBILE, 1],
] as const) {
  test(`ABOUT-12: ${columns} skill column(s) at ${viewport.width} x ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(PATH);
    const items = visiblePanel(page).locator("li");
    const lefts = await items.evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().left)),
    );
    expect(lefts.length).toBeGreaterThanOrEqual(columns);
    expect(new Set(lefts).size).toBe(columns);
  });
}

test("ABOUT-13: no axe violations with entries expanded and each tab selected", async ({ page }) => {
  test.setTimeout(120_000);
  for (let tabIndex = 0; tabIndex < categories.length; tabIndex += 1) {
    await expectNoAxeViolations(page, PATH, async (preparedPage) => {
      for (const button of await experienceButtons(preparedPage).all()) {
        if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
      }
      const tab = preparedPage.getByRole("tab").nth(tabIndex);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    });
  }
});

for (const viewport of AXE_VIEWPORTS) {
  test(`ABOUT-14: no layout shift while the page hydrates at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      const totals = { shift: 0 };
      Object.assign(window, { __layoutShift: totals });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) totals.shift += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(PATH, { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector('[data-reveal="pending"]') === null);
    const shift = await page.evaluate(
      () => (window as unknown as { __layoutShift: { shift: number } }).__layoutShift.shift,
    );
    expect(shift).toBeLessThan(0.01);
  });
}
