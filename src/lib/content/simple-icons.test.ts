import { expect, test } from "vitest";
import { simpleIconExists, simpleIconPath } from "./simple-icons";

test("CONTENT-10: simpleIconExists recognises real Simple Icons slugs only", () => {
  expect(simpleIconExists("react")).toBe(true);
  expect(simpleIconExists("notanicon")).toBe(false);
});

test("simpleIconPath returns the SVG path for a known slug", () => {
  expect(simpleIconPath("react")).toMatch(/^M/);
});

test("simpleIconPath returns null for an unknown slug", () => {
  expect(simpleIconPath("not-a-real-icon")).toBeNull();
});
