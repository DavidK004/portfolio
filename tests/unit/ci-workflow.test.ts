import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

type Step = {
  id?: string;
  if?: string;
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, string>;
  env?: Record<string, string>;
};
type Job = {
  needs?: string | string[];
  if?: string;
  env?: Record<string, string>;
  environment?: { name: string; url?: string };
  concurrency?: { group: string; "cancel-in-progress": boolean };
  steps: Step[];
};
type Workflow = { on: Record<string, unknown>; jobs: Record<string, Job> };

const workflow = parse(readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8")) as Workflow;
const { verify, deploy } = workflow.jobs;

describe("CI workflow", () => {
  it("OPS-02: deploy runs only after verify, only on push to main", () => {
    expect(deploy.needs).toBe("verify");
    expect(deploy.if).toBe("github.event_name == 'push' && github.ref == 'refs/heads/main'");
    expect(deploy.environment?.name).toBe("production");
  });

  it("OPS-02: only the deploy job uses secrets", () => {
    expect(JSON.stringify(verify)).not.toMatch(/secrets\./);
    expect(Object.keys(workflow.on).sort()).toEqual(["pull_request", "push"]);
  });

  it("OPS-03: deploys are serialized", () => {
    expect(deploy.concurrency).toEqual({ group: "deploy", "cancel-in-progress": false });
  });

  it("OPS-03: deploy joins the tailnet as tag:ci with a pinned action", () => {
    const tailscale = deploy.steps.find((step) => step.uses?.startsWith("tailscale/github-action@"));
    expect(tailscale?.uses).toMatch(/@[0-9a-f]{40}$/);
    expect(tailscale?.with).toEqual({
      "oauth-client-id": "${{ secrets.TS_OAUTH_CLIENT_ID }}",
      "oauth-secret": "${{ secrets.TS_OAUTH_SECRET }}",
      tags: "tag:ci",
    });
  });

  it("OPS-03: verify builds with the commit SHA", () => {
    expect(verify.env?.SOURCE_COMMIT).toBe("${{ github.sha }}");
  });

  it("OPS-02: a run whose commit is no longer main's head skips deploy and smoke check", () => {
    const guardIndex = deploy.steps.findIndex((step) => step.id === "main-head");
    const deployIndex = deploy.steps.findIndex((step) => step.run === "node scripts/deploy/deploy.ts");
    expect(guardIndex).toBeGreaterThan(-1);
    expect(guardIndex).toBe(deployIndex - 1);
    expect(deploy.steps[guardIndex].run).toContain("git ls-remote");
    for (const step of deploy.steps.slice(deployIndex)) {
      expect(step.if).toBe("steps.main-head.outputs.current == 'true'");
    }
  });

  it("OPS-10: deploy ends with the smoke check", () => {
    const runs = deploy.steps.map((step) => step.run);
    expect(runs.at(-1)).toBe("node scripts/deploy/smoke.ts");
    expect(runs.at(-2)).toBe("node scripts/deploy/deploy.ts");
  });

  it("CONTACT-17: both test builds bake in the dummy secrets and are checked", () => {
    const { scripts } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
      scripts: Record<string, string>;
    };
    for (const name of ["build:prelaunch", "build:launch"]) {
      expect(scripts[name]).toContain("TELEGRAM_BOT_TOKEN=000000000:dummy-telegram-bot-token");
      expect(scripts[name]).toContain("TELEGRAM_CHAT_ID=-1009876543210");
    }
    expect(scripts["ci:prelaunch"]).toContain("pnpm build:prelaunch && pnpm check:secrets &&");
    expect(scripts["ci:launch"]).toContain("pnpm build:launch && pnpm check:secrets &&");
  });
});
