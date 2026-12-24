import { describe, expect, it } from "vitest";
import { isUnknownProjectPath, UNKNOWN_PROJECT_REWRITE } from "./unknown-project";

const knownSlugs = ["portfolio"];

describe("isUnknownProjectPath", () => {
  it.each([
    ["/projects/nope", true],
    ["/projects/nope/opengraph-image", true],
    ["/projects/Portfolio", true],
    ["/projects/portfolio", false],
    ["/projects/opengraph-image", false],
    ["/projects/opengraph-image-1a2b3c", false],
    ["/projects/opengraph-image/extra", true],
    ["/projects/opengraph-imagex", true],
    ["/projects/portfolio/opengraph-image-1a2b3c", false],
    ["/projects/portfolio/extra", false],
    ["/projects", false],
    ["/projects/", false],
    ["/about", false],
    ["/projectsx/nope", false],
  ])("DETAIL-01: isUnknownProjectPath(%s) is %s", (pathname, expected) => {
    expect(isUnknownProjectPath(pathname, knownSlugs)).toBe(expected);
  });

  it("DETAIL-01: the rewrite target is a private App Router path", () => {
    expect(UNKNOWN_PROJECT_REWRITE).toBe("/__unknown-project");
  });
});
