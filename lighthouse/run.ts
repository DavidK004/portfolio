// Runs Lighthouse CI once per preset (mobile, then desktop). Desktop still runs after a mobile failure.
// It serves the build itself and warms it first (D-49): every audited URL is loaded once at each preset's
// screen size, so the server is warm and next/image has already encoded the images Lighthouse will request.
import { spawn, spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";
import { MOCK_SERVER_URL } from "../tests/mock-server/config.ts";
import lighthouseUrls from "./urls.cjs";

const origin = "http://127.0.0.1:3100";

// Lighthouse 13's screen emulation per preset (core/config/constants.js), so the warm-up requests the same image widths.
const screens = {
  mobile: { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1350, height: 940 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
} as const;
const presets = ["mobile", "desktop"] as const;

if (!process.env.CHROME_PATH) {
  process.env.CHROME_PATH = chromium.executablePath();
}

async function waitForServer(timeoutMilliseconds: number): Promise<void> {
  const deadline = Date.now() + timeoutMilliseconds;
  while (Date.now() < deadline) {
    try {
      await fetch(`${origin}/`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`The server on ${origin} did not start within ${timeoutMilliseconds} ms.`);
}

async function waitForMockServer(timeoutMilliseconds: number): Promise<void> {
  const deadline = Date.now() + timeoutMilliseconds;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${MOCK_SERVER_URL}/__mock/health`);
      if (response.ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`The mock server on ${MOCK_SERVER_URL} did not start within ${timeoutMilliseconds} ms.`);
}

async function warmUp(paths: readonly string[]): Promise<void> {
  const browser = await chromium.launch();
  try {
    for (const preset of presets) {
      const context = await browser.newContext(screens[preset]);
      const page = await context.newPage();
      for (const path of paths) {
        await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

// The mock Umami answers the /stats proxy, so no audited page waits on a real upstream.
const mockServer = spawn("node", ["tests/mock-server/server.ts"], { stdio: "inherit", detached: true });
const server = spawn("pnpm", ["start"], {
  env: { ...process.env, PORT: "3100", UMAMI_INTERNAL_URL: MOCK_SERVER_URL },
  stdio: "inherit",
  detached: true,
});

let failed = false;
try {
  await waitForMockServer(10_000);
  await waitForServer(60_000);
  await warmUp([...lighthouseUrls.indexable, ...lighthouseUrls.notFound]);
  for (const preset of presets) {
    console.log(`\n▶ Lighthouse CI: ${preset}`);
    const result = spawnSync("pnpm", ["exec", "lhci", "autorun", "--config=lighthouse/lighthouserc.cjs"], {
      stdio: "inherit",
      env: { ...process.env, LIGHTHOUSE_PRESET: preset },
    });
    if (result.status !== 0) failed = true;
  }
} catch (error) {
  console.error(error);
  failed = true;
} finally {
  // pnpm start runs node scripts/start.ts, which runs the standalone server: stop the whole process group.
  for (const child of [server, mockServer]) {
    try {
      if (child.pid) process.kill(-child.pid, "SIGTERM");
    } catch {
      // Already gone (ESRCH): the other kill and the exit code must not depend on it.
    }
  }
}

process.exit(failed ? 1 : 0);
