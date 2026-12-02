import { describe, expect, it } from "vitest";
import { counterAnnouncement } from "./counter";

describe("counterAnnouncement", () => {
  it("CONTACT-03: silent below 1900", () => {
    expect(counterAnnouncement(1899)).toBeNull();
  });

  it("CONTACT-03: announces remaining and over", () => {
    expect(counterAnnouncement(1900)).toBe("100 characters left");
    expect(counterAnnouncement(2000)).toBe("0 characters left");
    expect(counterAnnouncement(2012)).toBe("12 characters over the limit");
  });
});
