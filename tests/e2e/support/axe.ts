import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export const AXE_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

/**
 * Scrolls every hidden reveal section into view and waits until all of them are fully faded in, then scrolls back to
 * the top. Opacity-0 content stays in the accessibility tree, but visibility-dependent rules such as color-contrast
 * skip it, so a section still hidden below the fold (D-46) would be silently left out of those checks. Revealing first
 * makes axe audit that content fully, and waiting
 * for opacity 1 keeps it from catching a section mid-fade, whose partial opacity it reports as a color-contrast failure.
 */
async function revealAllSections(page: Page): Promise<void> {
  // <Reveal> starts "pending" on the server; wait until every section has mounted and picked its state.
  await page.waitForFunction(() => document.querySelector('[data-reveal="pending"]') === null);
  const sections = page.locator("[data-reveal]");
  for (const section of await sections.all()) {
    if ((await section.getAttribute("data-reveal")) !== "hidden") continue;
    await section.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(section).toHaveAttribute("data-reveal", "revealed");
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect
    .poll(() =>
      sections.evaluateAll((elements) => elements.every((element) => getComputedStyle(element).opacity === "1")),
    )
    .toBe(true);
}

/** Runs axe at desktop and mobile sizes. `prepare` puts the page into the state to audit (open a drawer, expand rows…). */
export async function expectNoAxeViolations(
  page: Page,
  path: string,
  prepare?: (page: Page) => Promise<void>,
): Promise<void> {
  for (const viewport of AXE_VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto(path);
    await revealAllSections(page);
    await prepare?.(page);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
    expect.soft(violations, `axe violations on ${path} at ${viewport.width}×${viewport.height}`).toEqual([]);
  }
}
