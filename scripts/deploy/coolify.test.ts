import { describe, expect, it } from "vitest";
import {
  CoolifyApiError,
  classifyDeploymentStatus,
  createCoolifyClient,
  isHealthyApplicationStatus,
  waitForDeployment,
  waitForHealthy,
  type FetchLike,
} from "./coolify.ts";

const TOKEN = "tok|secret";

type RecordedCall = { url: string; init?: RequestInit };

function fakeFetch(responses: Array<{ status: number; body?: unknown }>) {
  const calls: RecordedCall[] = [];
  const queue = [...responses];
  const fetch: FetchLike = async (url, init) => {
    calls.push({ url, init });
    const next = queue.shift();
    if (!next) throw new Error(`unexpected request to ${url}`);
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), { status: next.status });
  };
  return { fetch, calls };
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

/** Plays back statuses; an Error entry is thrown instead of returned. The last entry repeats. */
function statusClient(statuses: Array<string | Error>) {
  const queue = [...statuses];
  let last: string | Error = "";
  const nextStatus = async () => {
    last = queue.shift() ?? last;
    if (last instanceof Error) throw last;
    return last;
  };
  return {
    triggerDeploy: async () => "dep-1",
    getDeploymentStatus: nextStatus,
    getApplicationStatus: nextStatus,
  };
}

const silent = () => {};

describe("createCoolifyClient", () => {
  it("OPS-03: triggerDeploy POSTs the app uuid with a bearer token and returns the deployment uuid", async () => {
    const { fetch, calls } = fakeFetch([
      {
        status: 200,
        body: { deployments: [{ message: "queued", resource_uuid: "app-1", deployment_uuid: "dep-1" }] },
      },
    ]);
    const client = createCoolifyClient({ baseUrl: "https://coolify.test/", token: TOKEN, fetch });

    await expect(client.triggerDeploy("app-1")).resolves.toBe("dep-1");
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://coolify.test/api/v1/deploy?uuid=app-1&force=false");
    expect(calls[0].init?.method).toBe("POST");
    expect(new Headers(calls[0].init?.headers).get("Authorization")).toBe(`Bearer ${TOKEN}`);
  });

  it("OPS-03: triggerDeploy fails when no deployment is queued", async () => {
    const empty = fakeFetch([{ status: 200, body: { deployments: [] } }]);
    const emptyClient = createCoolifyClient({ baseUrl: "https://coolify.test", token: TOKEN, fetch: empty.fetch });
    await expect(emptyClient.triggerDeploy("app-1")).rejects.toThrow(/app-1/);

    const missing = fakeFetch([{ status: 404, body: { message: "Resource not found." } }]);
    const missingClient = createCoolifyClient({ baseUrl: "https://coolify.test", token: TOKEN, fetch: missing.fetch });
    const error = await missingClient.triggerDeploy("app-1").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(CoolifyApiError);
    expect((error as CoolifyApiError).status).toBe(404);
  });

  it("OPS-03: 401 and 403 explain the cause without leaking the token", async () => {
    const { fetch } = fakeFetch([
      { status: 401, body: { message: "Unauthenticated." } },
      { status: 403, body: { message: "Forbidden" } },
    ]);
    const client = createCoolifyClient({ baseUrl: "https://coolify.test", token: TOKEN, fetch });

    const unauthenticated = (await client.getDeploymentStatus("dep-1").catch((caught: unknown) => caught)) as Error;
    expect(unauthenticated.message).toMatch(/token/i);
    expect(unauthenticated.message).not.toContain(TOKEN);

    const forbidden = (await client.getApplicationStatus("app-1").catch((caught: unknown) => caught)) as Error;
    expect(forbidden.message).toMatch(/permission|API access/i);
    expect(forbidden.message).not.toContain(TOKEN);
  });

  it("OPS-03: every request has a timeout", async () => {
    const { fetch, calls } = fakeFetch([{ status: 200, body: { status: "queued" } }]);
    const client = createCoolifyClient({ baseUrl: "https://coolify.test", token: TOKEN, fetch });
    await client.getDeploymentStatus("dep-1");
    expect(calls[0].init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("OPS-03: status reads use the deployment and application endpoints", async () => {
    const { fetch, calls } = fakeFetch([
      { status: 200, body: { deployment_uuid: "dep-1", status: "in_progress" } },
      { status: 200, body: { uuid: "app-1", status: "running:healthy" } },
    ]);
    const client = createCoolifyClient({ baseUrl: "https://coolify.test", token: TOKEN, fetch });

    await expect(client.getDeploymentStatus("dep-1")).resolves.toBe("in_progress");
    await expect(client.getApplicationStatus("app-1")).resolves.toBe("running:healthy");
    expect(calls.map((call) => call.url)).toEqual([
      "https://coolify.test/api/v1/deployments/dep-1",
      "https://coolify.test/api/v1/applications/app-1",
    ]);
  });
});

describe("classifyDeploymentStatus", () => {
  it("OPS-03: classifyDeploymentStatus", () => {
    expect(classifyDeploymentStatus("queued")).toBe("pending");
    expect(classifyDeploymentStatus("in_progress")).toBe("pending");
    expect(classifyDeploymentStatus("finished")).toBe("succeeded");
    expect(classifyDeploymentStatus("failed")).toBe("failed");
    expect(classifyDeploymentStatus("cancelled-by-user")).toBe("failed");
    expect(classifyDeploymentStatus("weird")).toBe("failed");
  });

  it("OPS-06: isHealthyApplicationStatus accepts only running:healthy", () => {
    expect(isHealthyApplicationStatus("running:healthy")).toBe(true);
    expect(isHealthyApplicationStatus("running:unhealthy")).toBe(false);
    expect(isHealthyApplicationStatus("running:unknown")).toBe(false);
    expect(isHealthyApplicationStatus("exited")).toBe(false);
  });
});

describe("waitForDeployment", () => {
  it("OPS-03: waitForDeployment polls until finished", async () => {
    const clock = fakeClock();
    await waitForDeployment({
      client: statusClient(["queued", "in_progress", "finished"]),
      deploymentUuid: "dep-1",
      intervalMs: 10_000,
      timeoutMs: 1_200_000,
      ...clock,
      log: silent,
    });
    expect(clock.sleeps).toEqual([10_000, 10_000]);
  });

  it("OPS-03: waitForDeployment fails fast on a failed or unknown status", async () => {
    const clock = fakeClock();
    const waiting = waitForDeployment({
      client: statusClient(["in_progress", "cancelled-by-user"]),
      deploymentUuid: "dep-1",
      intervalMs: 10_000,
      timeoutMs: 1_200_000,
      ...clock,
      log: silent,
    });
    await expect(waiting).rejects.toThrow(/cancelled-by-user/);
    await expect(waiting).rejects.toThrow(/dep-1/);
    expect(clock.sleeps).toHaveLength(1);
  });

  it("OPS-03: waitForDeployment rides out network errors and 5xx", async () => {
    const clock = fakeClock();
    await waitForDeployment({
      client: statusClient([new TypeError("fetch failed"), new CoolifyApiError(502, "bad gateway"), "finished"]),
      deploymentUuid: "dep-1",
      intervalMs: 10_000,
      timeoutMs: 1_200_000,
      ...clock,
      log: silent,
    });
    expect(clock.sleeps).toEqual([10_000, 10_000]);
  });

  it("OPS-03: waitForDeployment stops at once on a 4xx answer", async () => {
    const clock = fakeClock();
    await expect(
      waitForDeployment({
        client: statusClient([new CoolifyApiError(401, "token rejected")]),
        deploymentUuid: "dep-1",
        intervalMs: 10_000,
        timeoutMs: 1_200_000,
        ...clock,
        log: silent,
      }),
    ).rejects.toThrow("token rejected");
    expect(clock.sleeps).toEqual([]);
  });

  it("OPS-03: waitForDeployment times out", async () => {
    const clock = fakeClock();
    await expect(
      waitForDeployment({
        client: statusClient(["in_progress"]),
        deploymentUuid: "dep-1",
        intervalMs: 10_000,
        timeoutMs: 30_000,
        ...clock,
        log: silent,
      }),
    ).rejects.toThrow(/timed out/);
  });
});

describe("waitForHealthy", () => {
  it("OPS-06: waitForHealthy waits for running:healthy", async () => {
    const clock = fakeClock();
    await waitForHealthy({
      client: statusClient(["running:starting", "running:healthy"]),
      appUuid: "app-1",
      intervalMs: 5_000,
      timeoutMs: 180_000,
      ...clock,
      log: silent,
    });
    expect(clock.sleeps).toEqual([5_000]);

    await expect(
      waitForHealthy({
        client: statusClient(["running:unhealthy"]),
        appUuid: "app-1",
        intervalMs: 5_000,
        timeoutMs: 20_000,
        ...fakeClock(),
        log: silent,
      }),
    ).rejects.toThrow(/running:unhealthy/);
  });

  it("OPS-06: waitForHealthy rides out a network error", async () => {
    const clock = fakeClock();
    await waitForHealthy({
      client: statusClient([new TypeError("fetch failed"), "running:healthy"]),
      appUuid: "app-1",
      intervalMs: 5_000,
      timeoutMs: 180_000,
      ...clock,
      log: silent,
    });
    expect(clock.sleeps).toEqual([5_000]);
  });
});
