import { describe, expect, it } from "vitest";
import type { FetchLike } from "./coolify.ts";
import { describeFetchError, isSameCommit, readVersionMeta, redirectProblem, runSmokeChecks } from "./smoke-checks.ts";

const SHA_A = "a".repeat(40);
const SHA_B = "b".repeat(40);
const APEX = "https://davidkatrinka.com/";

function tlsError(code: string) {
  return new TypeError("fetch failed", { cause: Object.assign(new Error("certificate problem"), { code }) });
}

function page(commit: string) {
  return `<html><head><meta name="version" content="${commit}"/></head><body></body></html>`;
}

// Answers are factories: each request gets a fresh Response (a clone() tee would block body.cancel()).
type Answer = (() => Response) | Error;

/** Answers each URL from its own queue; the last answer repeats. */
function fakeSite(answers: Record<string, Answer[]>) {
  const fetch: FetchLike = async (url) => {
    const queue = answers[url];
    if (!queue) throw new Error(`unexpected request to ${url}`);
    const answer = queue.length > 1 ? queue.shift()! : queue[0];
    if (answer instanceof Error) throw answer;
    return answer();
  };
  return fetch;
}

function redirect(status: number, location: string) {
  return () => new Response(null, { status, headers: { Location: location } });
}

function respond(status: number, body: string) {
  return () => new Response(body, { status });
}

function healthySite(commit: string, overrides: Record<string, Answer[]> = {}) {
  return fakeSite({
    [APEX]: [respond(200, page(commit))],
    "https://www.davidkatrinka.com/": [redirect(301, APEX)],
    "http://davidkatrinka.com/": [redirect(302, APEX)],
    ...overrides,
  });
}

function fakeClock() {
  let current = 0;
  const sleeps: number[] = [];
  return {
    sleeps,
    now: () => current,
    sleep: async (milliseconds: number) => {
      sleeps.push(milliseconds);
      current += milliseconds;
    },
  };
}

const baseOptions = { siteUrl: "https://davidkatrinka.com", intervalMs: 10_000, timeoutMs: 180_000, log: () => {} };

describe("smoke check helpers", () => {
  it("OPS-03: readVersionMeta reads the commit from the page", () => {
    expect(readVersionMeta(`<meta charSet="utf-8"/><meta name="version" content="${SHA_A}"/>`)).toBe(SHA_A);
    expect(readVersionMeta("<html><head></head></html>")).toBeNull();
  });

  it("OPS-03: isSameCommit", () => {
    expect(isSameCommit(SHA_A, SHA_A)).toBe(true);
    expect(isSameCommit("064b105", "064b10558093f38325e838ddea35486bdc6b1d5c")).toBe(true);
    expect(isSameCommit("dev", SHA_A)).toBe(false);
    expect(isSameCommit(null, SHA_A)).toBe(false);
    expect(isSameCommit(SHA_B, SHA_A)).toBe(false);
  });

  it("OPS-10: describeFetchError reports TLS error codes", () => {
    expect(describeFetchError(tlsError("DEPTH_ZERO_SELF_SIGNED_CERT"))).toContain("DEPTH_ZERO_SELF_SIGNED_CERT");
    expect(describeFetchError(new Error("boom"))).toContain("boom");
  });

  it("OPS-10: www must redirect permanently to the apex", () => {
    const expected = { location: APEX, permanentOnly: true };
    expect(redirectProblem({ status: 301, location: APEX }, expected)).toBeNull();
    expect(redirectProblem({ status: 308, location: "https://davidkatrinka.com" }, expected)).toBeNull();
    expect(redirectProblem({ status: 302, location: APEX }, expected)).toContain("302");
    expect(redirectProblem({ status: 301, location: "https://www.davidkatrinka.com/" }, expected)).not.toBeNull();
    expect(redirectProblem({ status: 200, location: null }, expected)).not.toBeNull();
  });

  it("OPS-10: http must redirect to https", () => {
    const expected = { location: APEX, permanentOnly: false };
    expect(redirectProblem({ status: 302, location: APEX }, expected)).toBeNull();
    expect(redirectProblem({ status: 308, location: APEX }, expected)).toBeNull();
    expect(redirectProblem({ status: 200, location: null }, expected)).not.toBeNull();
  });
});

describe("runSmokeChecks", () => {
  it("OPS-10: runSmokeChecks passes when all checks pass", async () => {
    const clock = fakeClock();
    await runSmokeChecks({ ...baseOptions, ...clock, expectedCommit: SHA_A, fetch: healthySite(SHA_A) });
    expect(clock.sleeps).toEqual([]);
  });

  it("OPS-10: runSmokeChecks retries a certificate error, then passes", async () => {
    const clock = fakeClock();
    const fetch = healthySite(SHA_A, {
      [APEX]: [tlsError("DEPTH_ZERO_SELF_SIGNED_CERT"), respond(200, page(SHA_A))],
    });
    await runSmokeChecks({ ...baseOptions, ...clock, expectedCommit: SHA_A, fetch });
    expect(clock.sleeps).toEqual([10_000]);
  });

  it("OPS-10: runSmokeChecks reports a different deployed commit", async () => {
    const run = runSmokeChecks({ ...baseOptions, ...fakeClock(), expectedCommit: SHA_A, fetch: healthySite(SHA_B) });
    await expect(run).rejects.toThrow(SHA_A);
    await expect(run).rejects.toThrow(SHA_B);
  });

  it("OPS-10: runSmokeChecks fails on a non-200 apex", async () => {
    const fetch = healthySite(SHA_A, { [APEX]: [respond(503, "no available server")] });
    await expect(runSmokeChecks({ ...baseOptions, ...fakeClock(), expectedCommit: SHA_A, fetch })).rejects.toThrow(
      "503",
    );
  });

  it("OPS-10: runSmokeChecks reports a certificate error that persists", async () => {
    const fetch = healthySite(SHA_A, { [APEX]: [tlsError("CERT_HAS_EXPIRED")] });
    await expect(runSmokeChecks({ ...baseOptions, ...fakeClock(), expectedCommit: SHA_A, fetch })).rejects.toThrow(
      "CERT_HAS_EXPIRED",
    );
  });
});
