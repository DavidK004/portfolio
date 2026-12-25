// No "use client" here: a plain module that client components import.
import type { ContactActionState } from "@/lib/contact/types";
import type { AnalyticsEvent } from "./events";

export type ContactSubmitResult = "sent" | "invalid" | "rate-limited" | "failed";

/** Sends a custom event to Umami when its script is loaded. Never throws. Never pass personal data. */
export function trackEvent(event: AnalyticsEvent, data?: Record<string, string>): void {
  try {
    window.umami?.track(event, data);
  } catch {
    // Analytics must never break the page.
  }
}

/** The `result` data value for a resolved contact action; `null` while idle. */
export function contactSubmitResult(state: ContactActionState): ContactSubmitResult | null {
  return state.status === "idle" ? null : state.status;
}
