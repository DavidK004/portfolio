// Post-deploy smoke check of the public site (OPS-10, OPS-03). Plain `node`, no dependencies.
// Global fetch verifies TLS (chain, expiry, hostname), so a fetch that resolves means the certificate is valid.
import type { FetchLike } from "./coolify.ts";

const VERSION_META = /<meta name="version" content="([^"]*)"/;
const COMMIT_SHA = /^[0-9a-f]{7,40}$/;
const PERMANENT_REDIRECTS = new Set([301, 308]);
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

export function readVersionMeta(html: string): string | null {
  return VERSION_META.exec(html)?.[1] ?? null;
}

export function isSameCommit(deployed: string | null, expected: string): boolean {
  if (deployed === null || !COMMIT_SHA.test(deployed)) return false;
  return expected.toLowerCase().startsWith(deployed);
}

export function describeFetchError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${error.message} (${code})` : error.message;
}

export function redirectProblem(
  response: { status: number; location: string | null },
  expected: { location: string; permanentOnly: boolean },
): string | null {
  const allowed = expected.permanentOnly ? PERMANENT_REDIRECTS : REDIRECTS;
  const kind = expected.permanentOnly ? "a permanent (301/308) redirect" : "a redirect";
  if (!allowed.has(response.status)) {
    return `returned ${response.status}, expected ${kind} to ${expected.location}`;
  }
  const target = response.location === null ? null : new URL(response.location, expected.location).href;
  if (target !== new URL(expected.location).href) {
    return `redirected to ${response.location ?? "nowhere"}, expected ${expected.location}`;
  }
  return null;
}

type SmokeOptions = {
  siteUrl: string;
  expectedCommit: string;
  fetch: FetchLike;
  sleep: (milliseconds: number) => Promise<void>;
  now: () => number;
  intervalMs: number;
  timeoutMs: number;
  log: (line: string) => void;
};

async function checkOnce(options: SmokeOptions): Promise<string[]> {
  const { host } = new URL(options.siteUrl);
  const apexUrl = `https://${host}/`;
  const problems: string[] = [];

  try {
    const response = await options.fetch(apexUrl, { redirect: "manual" });
    if (response.status === 200) {
      const deployed = readVersionMeta(await response.text());
      if (!isSameCommit(deployed, options.expectedCommit)) {
        problems.push(`${apexUrl} deployed ${deployed ?? "(no version meta)"}, expected ${options.expectedCommit}`);
      }
    } else {
      await response.body?.cancel();
      problems.push(`${apexUrl} returned ${response.status}, expected 200`);
    }
  } catch (error) {
    problems.push(`${apexUrl}: ${describeFetchError(error)}`);
  }

  const redirects = [
    { url: `https://www.${host}/`, permanentOnly: true },
    { url: `http://${host}/`, permanentOnly: false },
  ];
  for (const { url, permanentOnly } of redirects) {
    try {
      const response = await options.fetch(url, { redirect: "manual" });
      await response.body?.cancel();
      const problem = redirectProblem(
        { status: response.status, location: response.headers.get("location") },
        { location: apexUrl, permanentOnly },
      );
      if (problem) problems.push(`${url} ${problem}`);
    } catch (error) {
      problems.push(`${url}: ${describeFetchError(error)}`);
    }
  }
  return problems;
}

/** Retries the whole set until every check passes or time runs out, then throws every remaining problem. */
export async function runSmokeChecks(options: SmokeOptions): Promise<void> {
  const deadline = options.now() + options.timeoutMs;
  for (;;) {
    const problems = await checkOnce(options);
    if (problems.length === 0) return;
    if (options.now() + options.intervalMs > deadline) throw new Error(problems.join("\n"));
    for (const problem of problems) options.log(`retrying: ${problem}`);
    await options.sleep(options.intervalMs);
  }
}
