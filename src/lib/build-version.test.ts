import { describe, expect, it } from "vitest";
import { buildVersion } from "./build-version";

describe("buildVersion", () => {
  it("OPS-03: buildVersion returns the commit SHA", () => {
    expect(buildVersion({ SOURCE_COMMIT: "0123456789ABCDEF0123456789abcdef01234567" })).toBe(
      "0123456789abcdef0123456789abcdef01234567",
    );
    expect(buildVersion({ SOURCE_COMMIT: " 064b105\n" })).toBe("064b105");
  });

  it("OPS-03: buildVersion falls back to dev", () => {
    expect(buildVersion({})).toBe("dev");
    expect(buildVersion({ SOURCE_COMMIT: "" })).toBe("dev");
    expect(buildVersion({ SOURCE_COMMIT: "HEAD" })).toBe("dev");
    expect(buildVersion({ SOURCE_COMMIT: "abc12" })).toBe("dev");
    expect(buildVersion({ SOURCE_COMMIT: "0123456789abcdef0123456789abcdef012345678" })).toBe("dev");
  });
});
