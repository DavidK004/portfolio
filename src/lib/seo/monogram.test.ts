import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MONOGRAM } from "./monogram";

describe("MONOGRAM", () => {
  const iconSvg = readFileSync(join(process.cwd(), "src/app/icon.svg"), "utf8");

  it("SEO-07: icon.svg draws every MONOGRAM path with the same colours and stroke", () => {
    for (const path of MONOGRAM.paths) {
      expect(iconSvg).toContain(`d="${path}"`);
    }
    expect(iconSvg).toContain(`viewBox="${MONOGRAM.viewBox}"`);
    expect(iconSvg).toContain(MONOGRAM.foreground);
    expect(iconSvg).toContain(MONOGRAM.background);
    expect(iconSvg).toContain(`stroke-width="${MONOGRAM.strokeWidth}"`);
    expect(iconSvg).not.toContain("<text");
  });
});
