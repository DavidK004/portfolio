import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContactActionState } from "@/lib/contact/types";
import { contactSubmitResult, trackEvent } from "./track";

const VALUES = { name: "A", email: "a@b.co", message: "Hello" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("trackEvent", () => {
  it("ANALYTICS-05: is a no-op when window.umami is undefined", () => {
    vi.stubGlobal("window", {});
    expect(() => trackEvent("contact-submit", { result: "sent" })).not.toThrow();
  });

  it("ANALYTICS-05: swallows a throwing track", () => {
    vi.stubGlobal("window", {
      umami: {
        track: () => {
          throw new Error("blocked");
        },
      },
    });
    expect(() => trackEvent("contact-submit", { result: "sent" })).not.toThrow();
  });

  it("ANALYTICS-05: calls umami.track with the event and data", () => {
    const track = vi.fn();
    vi.stubGlobal("window", { umami: { track } });
    trackEvent("contact-submit", { result: "sent" });
    expect(track).toHaveBeenCalledExactlyOnceWith("contact-submit", { result: "sent" });
  });
});

describe("contactSubmitResult", () => {
  it("ANALYTICS-05: maps each status and idle to null", () => {
    const states: Array<[ContactActionState, string | null]> = [
      [{ status: "idle" }, null],
      [{ status: "invalid", fieldErrors: {}, values: VALUES }, "invalid"],
      [{ status: "sent", name: "A", email: "a@b.co" }, "sent"],
      [{ status: "rate-limited", values: VALUES }, "rate-limited"],
      [{ status: "failed", values: VALUES }, "failed"],
    ];
    for (const [state, expected] of states) expect(contactSubmitResult(state)).toBe(expected);
  });
});
