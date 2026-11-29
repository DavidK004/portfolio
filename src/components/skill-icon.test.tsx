import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { SkillIcon } from "./skill-icon";

test("HOME-06: skill icons are decorative for a slug, a local svg and no icon", () => {
  const slug = render(<SkillIcon icon="react" />);
  const slugSvg = slug.container.querySelector('svg[aria-hidden="true"]');
  expect(slugSvg).not.toBeNull();
  expect(slugSvg?.querySelector("path")?.getAttribute("d")).toMatch(/^M/);
  expect(slug.queryAllByRole("img")).toHaveLength(0);

  const local = render(<SkillIcon icon="/images/skills/x.svg" />);
  expect(local.container.querySelector("img")?.getAttribute("alt")).toBe("");
  expect(local.queryAllByRole("img")).toHaveLength(0);

  for (const icon of [undefined, "not-a-real-icon"]) {
    const generic = render(<SkillIcon icon={icon} />);
    expect(generic.container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(generic.queryAllByRole("img")).toHaveLength(0);
  }
});
