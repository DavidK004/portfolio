// Lighthouse CI config (OPS-08). One preset per run, chosen by LIGHTHOUSE_PRESET ("mobile" | "desktop"); see lighthouse/run.ts,
// which also serves and warms the build on :3100 before the runs (D-49).
const { indexable, notFound } = require("./urls.cjs");

const origin = "http://127.0.0.1:3100";
const preset = process.env.LIGHTHOUSE_PRESET === "desktop" ? "desktop" : "mobile";
const minimum = ["error", { minScore: 0.95 }];

// Anchored regex matching exactly the given paths on the local origin.
function urlPattern(paths) {
  const escaped = paths.map((path) => `${origin}${path}`.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  return `^(?:${escaped.join("|")})$`;
}

module.exports = {
  ci: {
    collect: {
      url: [...indexable, ...notFound].map((path) => `${origin}${path}`),
      numberOfRuns: 5,
      settings: {
        ...(preset === "desktop" ? { preset: "desktop" } : {}),
        chromeFlags: "--headless=new",
        // Lighthouse otherwise aborts on the 404 URL (NF-06).
        ignoreStatusCode: true,
      },
    },
    assert: {
      // lhci rejects a top-level aggregationMethod next to assertMatrix, so each entry sets its own.
      assertMatrix: [
        {
          matchingUrlPattern: urlPattern(indexable),
          aggregationMethod: "median-run",
          assertions: {
            "categories:performance": minimum,
            "categories:accessibility": minimum,
            "categories:best-practices": minimum,
            "categories:seo": minimum,
          },
        },
        {
          // The 404 page is noindex by design, so SEO is not asserted (D-28).
          matchingUrlPattern: urlPattern(notFound),
          aggregationMethod: "median-run",
          assertions: {
            "categories:performance": minimum,
            "categories:accessibility": minimum,
            "categories:best-practices": minimum,
          },
        },
      ],
    },
    // Reports stay local (and in CI artifacts), never on public storage.
    upload: { target: "filesystem", outputDir: `.lighthouseci/${preset}` },
  },
};
