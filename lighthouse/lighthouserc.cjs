// Lighthouse CI config (OPS-08). One preset per run, chosen by LIGHTHOUSE_PRESET ("mobile" | "desktop"); see lighthouse/run.ts.
const { indexable, notFound } = require("./urls.cjs");

const origin = "http://127.0.0.1:3100";
const preset = process.env.LIGHTHOUSE_PRESET === "desktop" ? "desktop" : "mobile";
const minimum = ["error", { minScore: 0.95 }];

module.exports = {
  ci: {
    collect: {
      url: [...indexable, ...notFound].map((path) => `${origin}${path}`),
      startServerCommand: "PORT=3100 pnpm start",
      startServerReadyPattern: "Ready in",
      numberOfRuns: 3,
      settings: {
        ...(preset === "desktop" ? { preset: "desktop" } : {}),
        chromeFlags: "--headless=new",
      },
    },
    assert: {
      aggregationMethod: "median-run",
      assertions: {
        "categories:performance": minimum,
        "categories:accessibility": minimum,
        "categories:best-practices": minimum,
        "categories:seo": minimum,
      },
    },
    // Reports stay local (and in CI artifacts), never on public storage.
    upload: { target: "filesystem", outputDir: `.lighthouseci/${preset}` },
  },
};
