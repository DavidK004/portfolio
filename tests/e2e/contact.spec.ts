import { expect, test, type Locator, type Page } from "@playwright/test";
import { profile } from "../../content/profile";
import { uiStrings } from "../../content/ui-strings";
import { DUMMY_TELEGRAM_BOT_TOKEN, DUMMY_TELEGRAM_CHAT_ID } from "../mock-server/config.ts";
import { expectNoAxeViolations } from "./support/axe";
import { cspViolations, recordCspViolations } from "./support/csp";
import { resetMock, setTelegramBehavior, telegramRequests } from "./support/mock-telegram";

const PATH = "/contact";
const strings = uiStrings.contact;
const FIELDS = ["name", "email", "message"] as const;
const TIME_ON_FORM_MS = 1500;
const VALID = { name: "Jane Doe", email: "jane@company.com", message: "Hello David, this is an E2E message." };

// The mock Telegram server is shared state, so the tests run one at a time.
test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

function nameField(page: Page): Locator {
  return page.getByRole("main").getByLabel("Name", { exact: true });
}

function emailField(page: Page): Locator {
  return page.getByRole("main").getByLabel("Email", { exact: true });
}

function messageField(page: Page): Locator {
  return page.getByRole("main").getByLabel("Message", { exact: true });
}

function sendButton(page: Page): Locator {
  return page.getByRole("button", { name: "Send Message" });
}

/** Next's route announcer is also a `role="alert"`, so the form's regions are looked up inside `<main>`. */
function failedAlert(page: Page): Locator {
  return page.getByRole("main").getByRole("alert");
}

/** The form sets `noValidate` once React has hydrated it; before that a click submits natively. */
async function gotoHydrated(page: Page): Promise<void> {
  await page.goto(PATH);
  await expect(page.locator("main form")).toHaveAttribute("novalidate", "");
}

async function fillValid(page: Page): Promise<void> {
  await nameField(page).fill(VALID.name);
  await emailField(page).fill(VALID.email);
  await messageField(page).fill(VALID.message);
}

async function expectValuesKept(page: Page): Promise<void> {
  await expect(nameField(page)).toHaveValue(VALID.name);
  await expect(emailField(page)).toHaveValue(VALID.email);
  await expect(messageField(page)).toHaveValue(VALID.message);
}

async function expectFailedAlert(page: Page, timeout?: number): Promise<void> {
  const alert = failedAlert(page);
  await expect(alert).toContainText("couldn't be sent", { timeout });
  await expect(alert.getByRole("link")).toHaveAttribute("href", `mailto:${profile.email}`);
}

test("CONTACT-01: h1 Contact me followed by the subtitle", async ({ page }) => {
  await page.goto(PATH);
  const heading = page.locator("h1");
  await expect(heading).toHaveCount(1);
  await expect(heading).toHaveText("Contact me");
  await expect(page.locator("h1 + p")).toHaveText(strings.subtitle);
});

test("CONTACT-02: labelled fields with autocomplete", async ({ page }) => {
  await page.goto(PATH);
  for (const label of ["Name", "Email", "Message"]) {
    const field = page.getByRole("main").getByRole("textbox", { name: label, exact: true });
    await expect(field).toHaveCount(1);
    const id = await field.getAttribute("id");
    expect(id, `${label} id`).toBeTruthy();
    const labelElement = page.locator("main label", { hasText: label });
    await expect(labelElement).toBeVisible();
    await expect(labelElement).toHaveAttribute("for", id ?? "");
  }
  await expect(nameField(page)).toHaveAttribute("autocomplete", "name");
  await expect(emailField(page)).toHaveAttribute("type", "email");
  await expect(emailField(page)).toHaveAttribute("autocomplete", "email");
});

test("CONTACT-04: empty submit shows three errors and focuses Name, with no request", async ({ page }) => {
  const actionPosts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).pathname === PATH) actionPosts.push(request.url());
  });
  await gotoHydrated(page);
  await sendButton(page).click();

  for (const field of FIELDS) {
    const control = page.locator(`#contact-${field}`);
    const error = page.locator(`#contact-${field}-error`);
    await expect(error).toHaveText(strings.errors[field]);
    await expect(control).toHaveAttribute("aria-invalid", "true");
    await expect(control).toHaveAttribute("aria-describedby", new RegExp(`(^|\\s)contact-${field}-error(\\s|$)`));
  }
  await expect(nameField(page)).toBeFocused();
  expect(actionPosts).toEqual([]);

  await nameField(page).fill(VALID.name);
  await nameField(page).blur();
  await expect(page.locator("#contact-name-error")).toHaveCount(0);
  await expect(nameField(page)).not.toHaveAttribute("aria-invalid", /.*/);
  await expect(page.locator("#contact-email-error")).toHaveText(strings.errors.email);
  await expect(page.locator("#contact-message-error")).toHaveText(strings.errors.message);
  expect(actionPosts).toEqual([]);
});

test("CONTACT-06: pending state; a double click sends once", async ({ page }) => {
  await setTelegramBehavior(page.request, { mode: "ok", delayMs: 1000 });
  await gotoHydrated(page);
  await fillValid(page);
  // Located without its name, which changes to "Sending…" after the first click.
  const button = page.locator('main form button[type="submit"]');
  await button.click();
  // Playwright waits for an aria-disabled button to become enabled, so the second click is forced through.
  await button.click({ force: true });

  const pendingButton = page.getByRole("button", { name: strings.sending });
  await expect(pendingButton).toBeDisabled();
  await expect(pendingButton).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("main").getByRole("status")).toHaveText(strings.sendingStatus);
  await expect(page.locator("main form")).toHaveAttribute("aria-busy", "true");

  await expect(page.getByRole("heading", { name: strings.sentHeading })).toBeVisible();
  expect(await telegramRequests(page.request)).toHaveLength(1);
});

test("CONTACT-07: a valid submission reaches Telegram once and focuses the success heading", async ({ page }) => {
  await gotoHydrated(page);
  await fillValid(page);
  await sendButton(page).click();

  const heading = page.getByRole("heading", { name: strings.sentHeading });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(page.getByText(`Thanks, ${VALID.name}. I'll reply to ${VALID.email} soon.`)).toBeVisible();

  const requests = await telegramRequests(page.request);
  expect(requests).toHaveLength(1);
  const [{ path, body }] = requests;
  expect(path).toBe(`/bot${DUMMY_TELEGRAM_BOT_TOKEN}/sendMessage`);
  expect(body.chat_id).toBe(DUMMY_TELEGRAM_CHAT_ID);
  expect("parse_mode" in body).toBe(false);
  for (const value of Object.values(VALID)) expect(body.text).toContain(value);
});

test("ANALYTICS-05: a sent message tracks contact-submit once, without personal data", async ({ page }) => {
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, { __umamiCalls: calls, umami: { track: (...args: unknown[]) => calls.push(args) } });
  });
  await gotoHydrated(page);
  await fillValid(page);
  await sendButton(page).click();
  await expect(page.getByRole("heading", { name: strings.sentHeading })).toBeVisible();

  const calls = await page.evaluate(() => (window as unknown as { __umamiCalls: unknown[][] }).__umamiCalls);
  expect(calls).toEqual([["contact-submit", { result: "sent" }]]);
  const serialized = JSON.stringify(calls);
  for (const value of Object.values(VALID)) expect(serialized).not.toContain(value);
});

test("CONTACT-08: Telegram 500 shows the failed alert, keeps inputs and focus", async ({ page }) => {
  await setTelegramBehavior(page.request, { mode: "error" });
  await gotoHydrated(page);
  await fillValid(page);
  await sendButton(page).click();

  await expectFailedAlert(page);
  await expectValuesKept(page);
  await expect(sendButton(page)).toBeFocused();

  // A later submit stopped by client validation clears the stale alert.
  await nameField(page).fill("");
  await sendButton(page).click();
  await expect(page.locator("#contact-name-error")).toHaveText(strings.errors.name);
  await expect(failedAlert(page)).toBeEmpty();
});

test("CONTACT-08: a Telegram timeout shows the failed alert", async ({ page }) => {
  test.setTimeout(30_000);
  await setTelegramBehavior(page.request, { mode: "hang" });
  await gotoHydrated(page);
  await fillValid(page);
  await sendButton(page).click();

  await expectFailedAlert(page, 15_000);
  await expectValuesKept(page);
});

test("CONTACT-08: a failed action request shows the failed alert", async ({ page }) => {
  await gotoHydrated(page);
  await page.route("**/contact", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await fillValid(page);
  await sendButton(page).click();

  await expectFailedAlert(page);
  await expectValuesKept(page);
  expect(await telegramRequests(page.request)).toHaveLength(0);
});

test("CONTACT-09: a filled honeypot sends nothing", async ({ page }) => {
  await gotoHydrated(page);
  await fillValid(page);
  await page.locator("#contact-website").evaluate((element) => {
    (element as HTMLInputElement).value = "https://spam.example";
  });
  await sendButton(page).click();

  await expect(page.getByRole("heading", { name: strings.sentHeading })).toBeVisible();
  expect(await telegramRequests(page.request)).toHaveLength(0);
});

test("CONTACT-10: a visitor who leaves and returns keeps the time already spent on the form", async ({ page }) => {
  const actionPosts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).pathname === PATH) {
      actionPosts.push(request.postData() ?? "");
    }
  });
  await gotoHydrated(page);
  await fillValid(page);
  // E2E runs with CONTACT_MIN_SUBMIT_MS=0, so the delivery alone can't show a restarted clock; elapsedMs can.
  // The visitor spends a known time on the form before leaving (a fixed wait is the point of this test).
  await page.waitForTimeout(TIME_ON_FORM_MS);

  // Client-side navigation away and back: Next keeps the left page hidden in <Activity> and re-runs its effects.
  const mainNavigation = page.getByRole("navigation", { name: "Main" });
  await mainNavigation.getByRole("link", { name: "About me", exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About me");
  await mainNavigation.getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact me");

  await expectValuesKept(page);
  await sendButton(page).click();
  await expect(page.getByRole("heading", { name: strings.sentHeading })).toBeVisible();
  expect(await telegramRequests(page.request)).toHaveLength(1);

  expect(actionPosts).toHaveLength(1);
  // The action posts multipart form data; React prefixes each FormData key with the argument's id ("_1_elapsedMs").
  const elapsedMs = /name="(?:_\d+_)?elapsedMs"\r\n\r\n(\d+)\r\n/.exec(actionPosts[0])?.[1];
  expect(elapsedMs, "elapsedMs field in the action request").toBeDefined();
  expect(Number(elapsedMs)).toBeGreaterThanOrEqual(TIME_ON_FORM_MS);
});

test("CONTACT-13: without JS a valid submission is delivered and an invalid one is re-rendered with errors", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(PATH);
    await fillValid(page);
    await sendButton(page).click();
    await expect(page.getByRole("heading", { name: strings.sentHeading })).toBeVisible();
    expect(await telegramRequests(page.request)).toHaveLength(1);

    const invalidPage = await context.newPage();
    await invalidPage.goto(PATH);
    await nameField(invalidPage).fill("A");
    await emailField(invalidPage).fill(VALID.email);
    await messageField(invalidPage).fill(VALID.message);
    await sendButton(invalidPage).click();
    await expect(invalidPage.locator("#contact-name-error")).toHaveText(strings.errors.name);
    await expect(nameField(invalidPage)).toHaveAttribute("aria-invalid", "true");
    await expect(emailField(invalidPage)).toHaveValue(VALID.email);
    await expect(messageField(invalidPage)).toHaveValue(VALID.message);
    expect(await telegramRequests(invalidPage.request)).toHaveLength(1);
  } finally {
    await context.close();
  }
});

test("CONTACT-14: input borders are line-strong", async ({ page }) => {
  await page.goto(PATH);
  for (const field of FIELDS) {
    const color = await page
      .locator(`#contact-${field}`)
      .evaluate((element) => getComputedStyle(element).borderTopColor);
    expect(color, field).toBe("rgb(107, 107, 138)");
  }
});

test("CONTACT-15: no axe violations idle, invalid and failed", async ({ page }) => {
  test.setTimeout(60_000);
  await expectNoAxeViolations(page, PATH);

  await expectNoAxeViolations(page, PATH, async (preparedPage) => {
    await expect(preparedPage.locator("main form")).toHaveAttribute("novalidate", "");
    await sendButton(preparedPage).click();
    await expect(preparedPage.locator("#contact-message-error")).toBeVisible();
  });

  await expectNoAxeViolations(page, PATH, async (preparedPage) => {
    await setTelegramBehavior(preparedPage.request, { mode: "error" });
    await expect(preparedPage.locator("main form")).toHaveAttribute("novalidate", "");
    await fillValid(preparedPage);
    await sendButton(preparedPage).click();
    await expect(failedAlert(preparedPage)).toContainText("couldn't be sent");
  });
});

test("CONTACT-16: the honeypot is not tabbable and not exposed", async ({ page }) => {
  await page.goto(PATH);
  await messageField(page).focus();
  await page.keyboard.press("Tab");
  await expect(sendButton(page)).toBeFocused();
  await expect(page.getByRole("textbox", { name: "Website" })).toHaveCount(0);
  const hiddenAncestor = await page
    .locator("#contact-website")
    .evaluate((element) => element.closest('[aria-hidden="true"]') !== null);
  expect(hiddenAncestor).toBe(true);
});

test("CONTACT-18: no CSP violation on load or after an invalid submit", async ({ page }) => {
  await recordCspViolations(page);
  await gotoHydrated(page);
  await page.waitForLoadState("networkidle");
  await sendButton(page).click();
  await expect(page.locator("#contact-message-error")).toBeVisible();
  expect(await cspViolations(page)).toEqual([]);
});
