import { expect, test } from "vitest";
import { tabIndexForKey } from "./tab-keys";

test("ABOUT-06: arrow keys wrap, Home and End jump", () => {
  const count = 6;
  expect(tabIndexForKey("ArrowRight", 0, count)).toBe(1);
  expect(tabIndexForKey("ArrowRight", 5, count)).toBe(0);
  expect(tabIndexForKey("ArrowLeft", 0, count)).toBe(5);
  expect(tabIndexForKey("ArrowLeft", 3, count)).toBe(2);
  expect(tabIndexForKey("Home", 4, count)).toBe(0);
  expect(tabIndexForKey("End", 1, count)).toBe(5);
});

test("ABOUT-06: other keys don't move the selection", () => {
  expect(tabIndexForKey("Enter", 2, 6)).toBeNull();
  expect(tabIndexForKey("ArrowDown", 2, 6)).toBeNull();
});

test("ABOUT-06: a single tab wraps onto itself", () => {
  expect(tabIndexForKey("ArrowRight", 0, 1)).toBe(0);
  expect(tabIndexForKey("ArrowLeft", 0, 1)).toBe(0);
});
