// Coolify v4 API client for the deploy job (overview.md → Deploy trigger, D-45).
// Runs under plain `node` (type stripping), so only erasable TypeScript and no dependencies.

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export type CoolifyClient = {
  triggerDeploy(appUuid: string): Promise<string>;
  getDeploymentStatus(deploymentUuid: string): Promise<string>;
  getApplicationStatus(appUuid: string): Promise<string>;
};

export class CoolifyApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "CoolifyApiError";
    this.status = status;
  }
}

type PollOptions = {
  client: CoolifyClient;
  intervalMs: number;
  timeoutMs: number;
  sleep: (milliseconds: number) => Promise<void>;
  now: () => number;
  log: (line: string) => void;
};

// Messages are built from the status and path only, never from request headers, so the token can't leak.
function describeFailure(status: number, path: string): string {
  if (status === 401)
    return `Coolify rejected the API token (401) on ${path}: it is missing, expired, paused or revoked.`;
  if (status === 403) {
    return `Coolify refused ${path} (403): the token lacks the permission or resource access, or API access is disabled in Settings → Advanced.`;
  }
  return `Coolify returned ${status} for ${path}.`;
}

export function createCoolifyClient(options: { baseUrl: string; token: string; fetch: FetchLike }): CoolifyClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");

  async function request(method: "GET" | "POST", path: string): Promise<unknown> {
    const response = await options.fetch(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${options.token}`, Accept: "application/json" },
    });
    if (!response.ok) throw new CoolifyApiError(response.status, describeFailure(response.status, path));
    return response.json();
  }

  async function readStatus(path: string): Promise<string> {
    const body = (await request("GET", path)) as { status?: unknown };
    if (typeof body.status !== "string") throw new Error(`Coolify returned no status for ${path}.`);
    return body.status;
  }

  return {
    async triggerDeploy(appUuid) {
      const path = `/api/v1/deploy?uuid=${encodeURIComponent(appUuid)}&force=false`;
      const body = (await request("POST", path)) as { deployments?: Array<{ deployment_uuid?: unknown }> };
      const deploymentUuid = body.deployments?.[0]?.deployment_uuid;
      if (typeof deploymentUuid !== "string" || deploymentUuid === "") {
        throw new Error(`Coolify queued no deployment for application ${appUuid}.`);
      }
      return deploymentUuid;
    },
    getDeploymentStatus: (deploymentUuid) => readStatus(`/api/v1/deployments/${encodeURIComponent(deploymentUuid)}`),
    getApplicationStatus: (appUuid) => readStatus(`/api/v1/applications/${encodeURIComponent(appUuid)}`),
  };
}

const PENDING_STATUSES = new Set(["queued", "in_progress"]);

/** Anything that isn't known to be pending or finished fails, so a new or renamed status can't stall the job. */
export function classifyDeploymentStatus(status: string): "pending" | "succeeded" | "failed" {
  if (status === "finished") return "succeeded";
  return PENDING_STATUSES.has(status) ? "pending" : "failed";
}

export function isHealthyApplicationStatus(status: string): boolean {
  return status === "running:healthy";
}

export async function waitForDeployment(options: PollOptions & { deploymentUuid: string }): Promise<void> {
  const deadline = options.now() + options.timeoutMs;
  for (;;) {
    const status = await options.client.getDeploymentStatus(options.deploymentUuid);
    options.log(`deployment ${options.deploymentUuid}: ${status}`);
    const outcome = classifyDeploymentStatus(status);
    if (outcome === "succeeded") return;
    if (outcome === "failed") throw new Error(`Deployment ${options.deploymentUuid} ended with status "${status}".`);
    if (options.now() + options.intervalMs > deadline) {
      throw new Error(`Deployment ${options.deploymentUuid} timed out (last status "${status}").`);
    }
    await options.sleep(options.intervalMs);
  }
}

export async function waitForHealthy(options: PollOptions & { appUuid: string }): Promise<void> {
  const deadline = options.now() + options.timeoutMs;
  for (;;) {
    const status = await options.client.getApplicationStatus(options.appUuid);
    options.log(`application ${options.appUuid}: ${status}`);
    if (isHealthyApplicationStatus(status)) return;
    if (options.now() + options.intervalMs > deadline) {
      throw new Error(`Application ${options.appUuid} did not become healthy in time (last status "${status}").`);
    }
    await options.sleep(options.intervalMs);
  }
}
