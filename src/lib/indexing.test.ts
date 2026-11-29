import { describe, expect, it } from "vitest";
import { isIndexingAllowed, robotsMetadata, robotsRules, siteUrl } from "./indexing";

describe("indexing", () => {
  it("SEO-03: indexing is on only for the exact string true", () => {
    expect(isIndexingAllowed({ ALLOW_INDEXING: "true" })).toBe(true);
    for (const value of [undefined, "", "false", "TRUE", "1", " true"]) {
      expect(isIndexingAllowed({ ALLOW_INDEXING: value })).toBe(false);
    }
  });

  it("SEO-03: robots disallows everything when indexing is off", () => {
    expect(robotsRules({ ALLOW_INDEXING: "false", SITE_URL: "https://davidkatrinka.com" })).toEqual({
      rules: { userAgent: "*", disallow: "/" },
    });
  });

  it("SEO-03: robots allows / and points at the sitemap when indexing is on", () => {
    expect(robotsRules({ ALLOW_INDEXING: "true", SITE_URL: "https://davidkatrinka.com/" })).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://davidkatrinka.com/sitemap.xml",
    });
    expect(robotsRules({ ALLOW_INDEXING: "true" }).sitemap).toBe("https://portfolio.example/sitemap.xml");
  });

  it("SEO-03: pages are noindex, nofollow unless indexing is on", () => {
    expect(robotsMetadata({})).toEqual({ index: false, follow: false });
    expect(robotsMetadata({ ALLOW_INDEXING: "false" })).toEqual({ index: false, follow: false });
    expect(robotsMetadata({ ALLOW_INDEXING: "true" })).toBeUndefined();
  });

  it("DETAIL-09: siteUrl strips trailing slashes and falls back to the placeholder", () => {
    expect(siteUrl({ SITE_URL: "https://davidkatrinka.com/" })).toBe("https://davidkatrinka.com");
    expect(siteUrl({})).toBe("https://portfolio.example");
    expect(siteUrl({ SITE_URL: "" })).toBe("https://portfolio.example");
  });
});
