import { expect, test } from "vitest";
import { simpleIconExists } from "./simple-icons";

test("CONTENT-10: simpleIconExists recognises real Simple Icons slugs only", () => {
  expect(simpleIconExists("react")).toBe(true);
  expect(simpleIconExists("notanicon")).toBe(false);
});
