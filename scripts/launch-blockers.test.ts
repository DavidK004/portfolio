import { describe, expect, it } from "vitest";
import { findLaunchBlockers } from "./launch-blockers.ts";

describe("findLaunchBlockers", () => {
  it("CONTENT-16: lorem ipsum is found case-insensitively", () => {
    const blockers = findLaunchBlockers([{ path: "page.html", text: "<p>Lorem  Ipsum dolor</p>" }]);
    expect(blockers).toHaveLength(1);
    expect(blockers[0]).toMatchObject({ path: "page.html", rule: "lorem-ipsum" });
  });

  it("CONTENT-16: the placeholder domain is found", () => {
    const blockers = findLaunchBlockers([
      { path: "about.html", text: '<link rel="canonical" href="https://portfolio.example/about">' },
    ]);
    expect(blockers).toHaveLength(1);
    expect(blockers[0]).toMatchObject({ path: "about.html", rule: "placeholder-domain" });
  });

  it("CONTENT-16: clean output has no blockers", () => {
    const html = '<html lang="en"><body><main><h1>Jane Doe</h1><p>Frontend engineer.</p></main></body></html>';
    expect(findLaunchBlockers([{ path: "index.html", text: html }])).toEqual([]);
  });

  it("CONTENT-16: every occurrence across files is reported", () => {
    const blockers = findLaunchBlockers([
      { path: "a.html", text: "lorem ipsum" },
      { path: "b.rsc", text: "see https://portfolio.example/" },
    ]);
    expect(blockers.map((blocker) => blocker.path)).toEqual(["a.html", "b.rsc"]);
  });

  it("CONTENT-16: the excerpt is at most 40 characters around the match, newlines collapsed", () => {
    const text = `${"a".repeat(30)}\nportfolio.example\n${"b".repeat(30)}`;
    const [blocker] = findLaunchBlockers([{ path: "x.html", text }]);
    expect(blocker?.excerpt).toBe(`${"a".repeat(10)} portfolio.example ${"b".repeat(10)}`);
    expect(blocker?.excerpt.length).toBeLessThanOrEqual(40);
  });
});
