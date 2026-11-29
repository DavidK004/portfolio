import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";

const require = createRequire(import.meta.url);
const configPath = require.resolve("../../lighthouse/lighthouserc.cjs");

type LighthouseConfig = {
  ci: {
    collect: { url: string[]; numberOfRuns: number; settings: { preset?: string } };
    assert: { assertions: Record<string, unknown> };
  };
};

function loadConfig(preset: "mobile" | "desktop"): LighthouseConfig {
  process.env.LIGHTHOUSE_PRESET = preset;
  delete require.cache[configPath];
  return require(configPath) as LighthouseConfig;
}

const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];

describe.each(["mobile", "desktop"] as const)("Lighthouse config (%s)", (preset) => {
  test(`OPS-08: Lighthouse asserts ≥ 0.95 in all four categories on ${preset}`, () => {
    const { ci } = loadConfig(preset);
    for (const category of CATEGORIES) {
      expect(ci.assert.assertions[`categories:${category}`]).toEqual(["error", { minScore: 0.95 }]);
    }
    expect(ci.collect.numberOfRuns).toBe(5); // D-49
    expect(ci.collect.url.length).toBeGreaterThan(0);
    for (const url of ci.collect.url) expect(url.startsWith("http://127.0.0.1:3100/")).toBe(true);
    expect(ci.collect.settings.preset).toBe(preset === "desktop" ? "desktop" : undefined);
  });
});
