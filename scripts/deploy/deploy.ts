// Deploy job step: trigger the Coolify deployment, wait for it to finish, then for the app to be healthy (OPS-03, OPS-06).
// Usage: COOLIFY_API_URL=… COOLIFY_API_TOKEN=… COOLIFY_APP_UUID=… node scripts/deploy/deploy.ts
import { setTimeout as sleep } from "node:timers/promises";
import { createCoolifyClient, waitForDeployment, waitForHealthy } from "./coolify.ts";
import { describeFetchError } from "./fetch-errors.ts";

const REQUIRED = ["COOLIFY_API_URL", "COOLIFY_API_TOKEN", "COOLIFY_APP_UUID"] as const;

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const appUuid = process.env.COOLIFY_APP_UUID!;
const client = createCoolifyClient({
  baseUrl: process.env.COOLIFY_API_URL!,
  token: process.env.COOLIFY_API_TOKEN!,
  fetch: (url, init) => fetch(url, init),
});
const clock = { sleep: (milliseconds: number) => sleep(milliseconds), now: () => Date.now(), log: console.log };

try {
  const deploymentUuid = await client.triggerDeploy(appUuid);
  console.log(`Queued deployment ${deploymentUuid}`);
  await waitForDeployment({ client, deploymentUuid, intervalMs: 10_000, timeoutMs: 20 * 60_000, ...clock });
  await waitForHealthy({ client, appUuid, intervalMs: 5_000, timeoutMs: 3 * 60_000, ...clock });
  console.log("Deployment finished and the application is healthy.");
} catch (error) {
  console.error(describeFetchError(error));
  process.exit(1);
}
