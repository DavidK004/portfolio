export type RateLimiter = {
  attempt(key: string): boolean;
  size(): number;
};

type RateLimiterOptions = {
  max: number;
  windowMs: number;
  now: () => number;
};

export function createRateLimiter({ max, windowMs, now }: RateLimiterOptions): RateLimiter {
  const logs = new Map<string, number[]>();

  function prune(currentTime: number) {
    const cutoff = currentTime - windowMs;
    for (const [key, log] of logs) {
      const remaining = log.filter((timestamp) => timestamp > cutoff);
      if (remaining.length === 0) logs.delete(key);
      else if (remaining.length !== log.length) logs.set(key, remaining);
    }
  }

  return {
    attempt(key) {
      const currentTime = now();
      prune(currentTime);
      const log = logs.get(key) ?? [];
      if (log.length >= max) return false;
      log.push(currentTime);
      logs.set(key, log);
      return true;
    },
    size: () => logs.size,
  };
}
