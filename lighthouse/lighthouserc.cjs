// Lighthouse CI config (OPS-08). One preset per run, chosen by LIGHTHOUSE_PRESET ("mobile" | "desktop"); see lighthouse/run.ts,
// which also serves and warms the build on :3100 before the runs (D-49).
const { indexable, notFound } = require("./urls.cjs");

const origin = "http://127.0.0.1:3100";
const preset = process.env.LIGHTHOUSE_PRESET === "desktop" ? "desktop" : "mobile";
const minimum = ["error", { minScore: 0.95 }];

// Regex alternation of the given paths on the local origin, escaped for use inside a pattern.
function escapedUrls(paths) {
  return paths.map((path) => `${origin}${path}`.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).join("|");
}

const aggregationMethod = "median-run";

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
          // The complement of the 404 entry: lhci silently skips a URL no entry matches, so every other URL
          // (a redirected page, a URL added to collect.url) gets all four categories rather than none.
          matchingUrlPattern: `^(?!(?:${escapedUrls(notFound)})$)`,
          aggregationMethod,
          assertions: {
            "categories:performance": minimum,
            "categories:accessibility": minimum,
            "categories:best-practices": minimum,
            "categories:seo": minimum,
          },
        },
        {
          // The 404 page is noindex by design, so SEO is not asserted (D-28).
          matchingUrlPattern: `^(?:${escapedUrls(notFound)})$`,
          aggregationMethod,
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
