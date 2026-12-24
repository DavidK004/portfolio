import { expect, test } from "vitest";

import { sitemapEntries } from "./sitemap";

const buildDate = "2026-12-25T10:00:00.000Z";

test("SEO-02: the sitemap lists the bare origin, the static pages, then every project", () => {
  const entries = sitemapEntries({
    origin: "https://x.test",
    buildDate,
    projects: [
      { slug: "a", startedOn: "2026-01-01" },
      { slug: "b", startedOn: "2025-05-01", finishedOn: "2026-03-01" },
    ],
  });

  expect(entries.map((entry) => entry.url)).toEqual([
    "https://x.test",
    "https://x.test/projects",
    "https://x.test/about",
    "https://x.test/contact",
    "https://x.test/projects/a",
    "https://x.test/projects/b",
  ]);
});

test("SEO-02: static pages use the build date and projects use finishedOn, else startedOn", () => {
  const entries = sitemapEntries({
    origin: "https://x.test",
    buildDate,
    projects: [
      { slug: "a", startedOn: "2026-01-01" },
      { slug: "b", startedOn: "2025-05-01", finishedOn: "2026-03-01" },
    ],
  });

  expect(entries.slice(0, 4).map((entry) => entry.lastModified)).toEqual([buildDate, buildDate, buildDate, buildDate]);
  expect(entries[4].lastModified).toBe("2026-01-01");
  expect(entries[5].lastModified).toBe("2026-03-01");
});
