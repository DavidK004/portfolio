import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limiter";

describe("rate limiter", () => {
  it("CONTACT-11: 6th attempt in the window is limited; the window slides; other IPs are unaffected", () => {
    let clock = 0;
    const limiter = createRateLimiter({ max: 5, windowMs: 3_600_000, now: () => clock });
    for (const time of [0, 1000, 2000, 3000, 4000]) {
      clock = time;
      expect(limiter.attempt("1.1.1.1")).toBe(true);
    }
    clock = 5000;
    expect(limiter.attempt("1.1.1.1")).toBe(false);
    expect(limiter.attempt("2.2.2.2")).toBe(true);
    clock = 3_600_000;
    expect(limiter.attempt("1.1.1.1")).toBe(true);
    clock = 3_600_001;
    expect(limiter.attempt("1.1.1.1")).toBe(false);
  });

  it("CONTACT-11: rejected attempts don't extend the block", () => {
    let clock = 0;
    const limiter = createRateLimiter({ max: 1, windowMs: 10, now: () => clock });
    expect(limiter.attempt("a")).toBe(true);
    clock = 5;
    expect(limiter.attempt("a")).toBe(false);
    clock = 10;
    expect(limiter.attempt("a")).toBe(true);
  });

  it("rate limiter forgets idle IPs", () => {
    let clock = 0;
    const limiter = createRateLimiter({ max: 5, windowMs: 10, now: () => clock });
    for (let index = 0; index < 100; index += 1) limiter.attempt(`ip-${index}`);
    expect(limiter.size()).toBe(100);
    clock = 11;
    limiter.attempt("fresh");
    expect(limiter.size()).toBe(1);
  });
});
