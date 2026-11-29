import { expect, test } from "vitest";
import { wrapFocusTarget } from "./focus-wrap";

const items = ["first", "middle", "last"];

test("SHELL-09: Tab on the last item wraps to the first", () =>
  expect(wrapFocusTarget(items, "last", false)).toBe("first"));

test("Review Focus: Shift+Tab on the first item wraps to the last", () =>
  expect(wrapFocusTarget(items, "first", true)).toBe("last"));

test("SHELL-09: inside the list the browser moves focus", () => {
  expect(wrapFocusTarget(items, "middle", false)).toBeNull();
  expect(wrapFocusTarget(items, "middle", true)).toBeNull();
});

test("SHELL-09: focus outside the list is pulled back in", () => {
  expect(wrapFocusTarget(items, "elsewhere", false)).toBe("first");
  expect(wrapFocusTarget(items, "elsewhere", true)).toBe("last");
});

test("SHELL-09: an empty list never wraps", () => expect(wrapFocusTarget([], null, false)).toBeNull());
