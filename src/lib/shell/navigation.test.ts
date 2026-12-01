import { expect, test } from "vitest";

import { currentNavHref, NAV_ITEMS, navPrefetch } from "./navigation";

test("SHELL-03: nav items, labels and hrefs in order", () => {
  expect(NAV_ITEMS.map(({ href, label }) => [href, label])).toEqual([
    ["/", "Home"],
    ["/projects", "Projects"],
    ["/about", "About me"],
    ["/contact", "Contact"],
  ]);
});

test("SHELL-03: only the nav items of built pages prefetch (D-41)", () => {
  expect(NAV_ITEMS.filter(({ prefetch }) => prefetch).map(({ href }) => href)).toEqual(["/", "/projects", "/about"]);
});

test("SHELL-03: navPrefetch reads the nav item's prefetch flag", () => {
  expect(navPrefetch("/")).toBe(true);
  expect(navPrefetch("/about")).toBe(true);
  expect(navPrefetch("/contact")).toBe(false);
});

test.each([
  ["/", "/"],
  ["/projects", "/projects"],
  ["/projects/portfolio", "/projects"],
  ["/about", "/about"],
  ["/contact", "/contact"],
  ["/projects/", "/projects"],
  ["/projects/does-not-exist", null],
  ["/projects/portfolio/extra", null],
  ["/about/team", null],
  ["/projectsx", null],
  ["/this-page-does-not-exist", null],
  ["/_not-found", null],
])("SHELL-04: %s marks %s", (pathname, expected) => {
  expect(currentNavHref(pathname, ["portfolio"])).toBe(expected);
});
