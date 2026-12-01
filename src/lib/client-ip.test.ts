import { describe, expect, it } from "vitest";
import { clientIpFromForwardedFor } from "./client-ip";

describe("clientIpFromForwardedFor", () => {
  it("returns a single address as is", () => {
    expect(clientIpFromForwardedFor("203.0.113.9")).toBe("203.0.113.9");
  });
  it("takes the rightmost entry", () => {
    expect(clientIpFromForwardedFor("1.1.1.1, 10.0.0.2")).toBe("10.0.0.2");
  });
  it("ignores trailing empty entries and whitespace", () => {
    expect(clientIpFromForwardedFor("1.1.1.1, 10.0.0.2 , ")).toBe("10.0.0.2");
  });
  it("falls back to unknown", () => {
    expect(clientIpFromForwardedFor("")).toBe("unknown");
    expect(clientIpFromForwardedFor(" , ")).toBe("unknown");
    expect(clientIpFromForwardedFor(null)).toBe("unknown");
  });
});
