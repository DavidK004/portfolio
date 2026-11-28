// Runs Lighthouse CI once per preset (mobile, then desktop). Desktop still runs after a mobile failure.
import { spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

if (!process.env.CHROME_PATH) {
  process.env.CHROME_PATH = chromium.executablePath();
}

let failed = false;
for (const preset of ["mobile", "desktop"]) {
  console.log(`\n▶ Lighthouse CI: ${preset}`);
  const result = spawnSync("pnpm", ["exec", "lhci", "autorun", "--config=lighthouse/lighthouserc.cjs"], {
    stdio: "inherit",
    env: { ...process.env, LIGHTHOUSE_PRESET: preset },
  });
  if (result.status !== 0) failed = true;
}

process.exit(failed ? 1 : 0);
