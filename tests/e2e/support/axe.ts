import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export const AXE_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

/** Runs axe at desktop and mobile sizes. `prepare` puts the page into the state to audit (open a drawer, expand rows…). */
export async function expectNoAxeViolations(
  page: Page,
  path: string,
  prepare?: (page: Page) => Promise<void>,
): Promise<void> {
  for (const viewport of AXE_VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto(path);
    await prepare?.(page);
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const violations = results.violations.map((violation) => ({
      id: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    }));
    expect.soft(violations, `axe violations on ${path} at ${viewport.width}×${viewport.height}`).toEqual([]);
  }
}
