import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";

const require = createRequire(import.meta.url);
const configPath = require.resolve("../../lighthouse/lighthouserc.cjs");

type LighthouseConfig = {
  ci: {
    collect: {
      url: string[];
      numberOfRuns: number;
      settings: { preset?: string; ignoreStatusCode?: boolean };
    };
    assert: {
      assertMatrix: { matchingUrlPattern: string; aggregationMethod?: string; assertions: Record<string, unknown> }[];
    };
  };
};

function loadConfig(preset: "mobile" | "desktop"): LighthouseConfig {
  process.env.LIGHTHOUSE_PRESET = preset;
  delete require.cache[configPath];
  return require(configPath) as LighthouseConfig;
}

const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const MINIMUM = ["error", { minScore: 0.95 }];
const ORIGIN = "http://127.0.0.1:3100";
const NOT_FOUND_URL = `${ORIGIN}/this-page-does-not-exist`;
const { indexable } = require("../../lighthouse/urls.cjs") as { indexable: string[] };

function entriesMatching(config: LighthouseConfig, url: string) {
  return config.ci.assert.assertMatrix.filter((entry) => new RegExp(entry.matchingUrlPattern).test(url));
}

describe.each(["mobile", "desktop"] as const)("Lighthouse config (%s)", (preset) => {
  test(`OPS-08: every indexable URL asserts ≥ 0.95 in all four categories on ${preset}`, () => {
    const config = loadConfig(preset);
    const { ci } = config;
    for (const path of indexable) {
      const url = `${ORIGIN}${path}`;
      expect(ci.collect.url).toContain(url);
      const entries = entriesMatching(config, url);
      expect(entries).toHaveLength(1);
      expect(entries[0].aggregationMethod).toBe("median-run");
      for (const category of CATEGORIES) {
        expect(entries[0].assertions[`categories:${category}`]).toEqual(MINIMUM);
      }
    }
    expect(ci.collect.numberOfRuns).toBe(5); // D-49
    expect(ci.collect.url.length).toBeGreaterThan(0);
    for (const url of ci.collect.url) expect(url.startsWith(`${ORIGIN}/`)).toBe(true);
    expect(ci.collect.settings.preset).toBe(preset === "desktop" ? "desktop" : undefined);
  });

  test(`OPS-08: every collected URL and any other URL matches exactly one entry, so nothing fails open on ${preset}`, () => {
    const config = loadConfig(preset);
    for (const url of config.ci.collect.url) expect(entriesMatching(config, url), url).toHaveLength(1);
    const entries = entriesMatching(config, `${ORIGIN}/somewhere/`);
    expect(entries).toHaveLength(1);
    for (const category of CATEGORIES) {
      expect(entries[0].assertions[`categories:${category}`]).toEqual(MINIMUM);
    }
  });

  test(`NF-06: the 404 URL asserts three categories and skips SEO (D-28) on ${preset}`, () => {
    const config = loadConfig(preset);
    expect(config.ci.collect.url).toContain(NOT_FOUND_URL);
    const entries = entriesMatching(config, NOT_FOUND_URL);
    expect(entries).toHaveLength(1);
    expect(entries[0].aggregationMethod).toBe("median-run");
    for (const category of ["performance", "accessibility", "best-practices"]) {
      expect(entries[0].assertions[`categories:${category}`]).toEqual(MINIMUM);
    }
    expect(entries[0].assertions).not.toHaveProperty("categories:seo");
    expect(config.ci.collect.settings.ignoreStatusCode).toBe(true);
  });
});
