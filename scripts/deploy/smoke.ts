// Deploy job step: the public site serves the deployed commit over valid TLS, with the www and http redirects (OPS-10).
// Usage: EXPECTED_COMMIT=<sha> [SITE_URL=https://davidkatrinka.com] node scripts/deploy/smoke.ts
import { setTimeout as sleep } from "node:timers/promises";
import { runSmokeChecks } from "./smoke-checks.ts";

const expectedCommit = process.env.EXPECTED_COMMIT;
if (!expectedCommit) {
  console.error("Missing environment variable: EXPECTED_COMMIT");
  process.exit(1);
}
const siteUrl = process.env.SITE_URL || "https://davidkatrinka.com";

try {
  await runSmokeChecks({
    siteUrl,
    expectedCommit,
    fetch: (url, init) => fetch(url, init),
    sleep: (milliseconds) => sleep(milliseconds),
    now: () => Date.now(),
    intervalMs: 10_000,
    timeoutMs: 3 * 60_000,
    log: console.log,
  });
  console.log(`Smoke check passed: ${siteUrl} serves ${expectedCommit}.`);
} catch (error) {
  console.error(`Smoke check failed:\n${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
