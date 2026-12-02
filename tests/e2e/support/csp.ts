import type { Page } from "@playwright/test";

type CspViolation = { directive: string; blockedUri: string; sourceFile: string; sample: string };
type CspWindow = Window & { __cspViolations?: CspViolation[] };

/**
 * Records `securitypolicyviolation` events from the first script on (D-29). It has to be an init script: a violation
 * raised while a chunk evaluates (Zod's eval probe, for example) fires before any test code could attach a listener.
 * Call it before `page.goto`.
 */
export async function recordCspViolations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const violations: CspViolation[] = [];
    (window as CspWindow).__cspViolations = violations;
    window.addEventListener(
      "securitypolicyviolation",
      (event) => {
        violations.push({
          directive: event.effectiveDirective,
          blockedUri: event.blockedURI,
          sourceFile: event.sourceFile,
          sample: event.sample,
        });
      },
      { capture: true },
    );
  });
}

export async function cspViolations(page: Page): Promise<CspViolation[]> {
  return page.evaluate(() => (window as CspWindow).__cspViolations ?? []);
}
