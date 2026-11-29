import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { LatestProject } from "./latest-project";

test("HOME-05: with no project, Latest Project and its heading don't render", () => {
  const { container, queryByRole } = render(<LatestProject project={null} tagSkills={[]} />);
  expect(container.innerHTML).toBe("");
  expect(queryByRole("heading", { name: "Latest Project" })).toBeNull();
});
