import "server-only";
import type { ContactConfig } from "./config";
import { createRateLimiter, type RateLimiter } from "./rate-limiter";

// In memory by design (D-05): resets on deploy.
// The limiter's config is read once, on first use: the env is fixed for the life of the process.
let rateLimiter: RateLimiter | undefined;

export function getContactRateLimiter(config: ContactConfig): RateLimiter {
  rateLimiter ??= createRateLimiter({
    max: config.rateLimitMax,
    windowMs: config.rateLimitWindowMs,
    now: Date.now,
  });
  return rateLimiter;
}
