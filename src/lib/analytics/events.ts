// No "use client" here: a constant exported from a client module becomes a client reference in server components.

export type AnalyticsEvent = "cv-open" | "project-live" | "project-code" | "social-click" | "contact-submit";
export type SocialNetwork = "github" | "linkedin" | "telegram" | "email";
export type UmamiEventAttributes = { "data-umami-event": AnalyticsEvent } & Record<
  `data-umami-event-${string}`,
  string
>;

/** The `data-umami-event*` attributes Umami's script turns into a custom event. Never pass personal data. */
export function umamiEventAttributes(event: AnalyticsEvent, data: Record<string, string> = {}): UmamiEventAttributes {
  const attributes: Record<string, string> = { "data-umami-event": event };
  for (const [key, value] of Object.entries(data)) attributes[`data-umami-event-${key}`] = value;
  return attributes as UmamiEventAttributes;
}
