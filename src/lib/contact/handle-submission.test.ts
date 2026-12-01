import { describe, expect, it, vi } from "vitest";
import { handleContactSubmission, type ContactDependencies } from "./handle-submission";
import { createRateLimiter } from "./rate-limiter";

const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);

function makeForm(overrides: Record<string, string | null> = {}): FormData {
  const fields: Record<string, string | null> = {
    name: "Jane Doe",
    email: "jane@company.com",
    message: "Hello there, David!",
    website: "",
    elapsedMs: "5000",
    ...overrides,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== null) form.set(key, value);
  }
  return form;
}

function makeDeps(overrides: Partial<ContactDependencies> = {}) {
  const deliver = vi.fn<(text: string) => Promise<boolean>>().mockResolvedValue(true);
  const deps: ContactDependencies = {
    now: () => NOW,
    clientIp: "1.2.3.4",
    minSubmitMs: 3000,
    rateLimiter: createRateLimiter({ max: 5, windowMs: 3_600_000, now: () => NOW }),
    deliver,
    ...overrides,
  };
  return { deps, deliver };
}

describe("handleContactSubmission", () => {
  it("CONTACT-05: invalid data returns field errors without delivery", async () => {
    const { deps, deliver } = makeDeps();
    const state = await handleContactSubmission(makeForm({ name: "a" }), deps);
    expect(state.status).toBe("invalid");
    if (state.status !== "invalid") return;
    expect(state.fieldErrors.name).toBeDefined();
    expect(state.values.name).toBe("a");
    expect(deliver).not.toHaveBeenCalled();
  });

  it("CONTACT-09: a filled honeypot is a silent success", async () => {
    const { deps, deliver } = makeDeps();
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const state = await handleContactSubmission(makeForm({ website: "https://spam.example" }), deps);
      expect(state).toEqual({ status: "sent", name: "Jane Doe", email: "jane@company.com" });
    }
    expect(deliver).not.toHaveBeenCalled();
    expect((await handleContactSubmission(makeForm(), deps)).status).toBe("sent");
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it("CONTACT-10: too fast is dropped; at the threshold is sent; missing is sent", async () => {
    const { deps, deliver } = makeDeps();
    expect((await handleContactSubmission(makeForm({ elapsedMs: "2999" }), deps)).status).toBe("sent");
    expect(deliver).not.toHaveBeenCalled();
    await handleContactSubmission(makeForm({ elapsedMs: "3000" }), deps);
    expect(deliver).toHaveBeenCalledTimes(1);
    await handleContactSubmission(makeForm({ elapsedMs: null }), deps);
    expect(deliver).toHaveBeenCalledTimes(2);
    await handleContactSubmission(makeForm({ elapsedMs: "abc" }), deps);
    await handleContactSubmission(makeForm({ elapsedMs: "-5" }), deps);
    expect(deliver).toHaveBeenCalledTimes(4);
  });

  it("CONTACT-11: the 6th valid submission from one IP is rate-limited", async () => {
    const { deps, deliver } = makeDeps();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await handleContactSubmission(makeForm(), deps)).status).toBe("sent");
    }
    const state = await handleContactSubmission(makeForm(), deps);
    expect(state).toEqual({
      status: "rate-limited",
      values: { name: "Jane Doe", email: "jane@company.com", message: "Hello there, David!" },
    });
    expect(deliver).toHaveBeenCalledTimes(5);
    const other = await handleContactSubmission(makeForm(), { ...deps, clientIp: "5.6.7.8" });
    expect(other.status).toBe("sent");
  });

  it("CONTACT-08: delivery failure keeps the values", async () => {
    const { deps, deliver } = makeDeps();
    deliver.mockResolvedValue(false);
    const state = await handleContactSubmission(makeForm({ name: "  Jane Doe  " }), deps);
    expect(state).toEqual({
      status: "failed",
      values: { name: "  Jane Doe  ", email: "jane@company.com", message: "Hello there, David!" },
    });
  });

  it("CONTACT-07: the delivered text is built from the trimmed data", async () => {
    const { deps, deliver } = makeDeps();
    await handleContactSubmission(makeForm({ name: "  Jane Doe  " }), deps);
    const text = deliver.mock.calls[0]?.[0] ?? "";
    expect(text).toContain("Name: Jane Doe\n");
    expect(text).toContain(`Sent: ${new Date(NOW).toISOString()}`);
  });
});
