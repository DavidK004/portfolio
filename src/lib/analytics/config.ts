export type UmamiScriptAttributes = {
  src: "/stats/script.js";
  "data-website-id": string;
  "data-host-url": "/stats";
  "data-do-not-track": "true";
};

/** Attributes for the first-party Umami tag, or null when no website id is set (analytics off). */
export function umamiScriptAttributes(env: { UMAMI_WEBSITE_ID?: string }): UmamiScriptAttributes | null {
  const websiteId = env.UMAMI_WEBSITE_ID?.trim();
  if (!websiteId) return null;
  return {
    src: "/stats/script.js",
    "data-website-id": websiteId,
    "data-host-url": "/stats",
    "data-do-not-track": "true",
  };
}
