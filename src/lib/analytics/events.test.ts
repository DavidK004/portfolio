import { describe, expect, it } from "vitest";
import { umamiEventAttributes } from "./events";

describe("umamiEventAttributes", () => {
  it("ANALYTICS-04: event data becomes data-umami-event-* attributes", () => {
    expect(umamiEventAttributes("social-click", { network: "github" })).toEqual({
      "data-umami-event": "social-click",
      "data-umami-event-network": "github",
    });
  });

  it("ANALYTICS-04: without data only the event key is returned", () => {
    expect(umamiEventAttributes("cv-open")).toEqual({ "data-umami-event": "cv-open" });
  });
});
