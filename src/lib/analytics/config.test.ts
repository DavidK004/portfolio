import { describe, expect, it } from "vitest";
import { umamiScriptAttributes } from "./config";

describe("umamiScriptAttributes", () => {
  it("ANALYTICS-01: no website id means no script", () => {
    for (const value of [undefined, "", "  "]) {
      expect(umamiScriptAttributes({ UMAMI_WEBSITE_ID: value })).toBeNull();
    }
  });

  it("ANALYTICS-02: a website id gives the first-party script attributes, trimmed", () => {
    expect(umamiScriptAttributes({ UMAMI_WEBSITE_ID: " abc " })).toEqual({
      src: "/stats/script.js",
      "data-website-id": "abc",
      "data-host-url": "/stats",
      "data-do-not-track": "true",
    });
  });
});
