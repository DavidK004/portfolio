import { expect, test } from "vitest";

import { rootTitle } from "./titles";

test("SHELL-18: root title and page template", () => {
  expect(rootTitle({ name: "David Katrinka", role: "Junior Frontend Developer" })).toEqual({
    default: "David Katrinka · Junior Frontend Developer",
    template: "%s · David Katrinka",
  });
});
