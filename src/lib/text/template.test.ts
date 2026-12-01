import { describe, expect, it } from "vitest";
import { uiStrings } from "@/lib/content/shared";
import { formatTemplate, splitAtPlaceholder } from "./template";

describe("formatTemplate", () => {
  it("CONTACT-03: replaces every placeholder", () => {
    expect(formatTemplate("Thanks, {name}. {name}!", { name: "Jo" })).toBe("Thanks, Jo. Jo!");
    expect(formatTemplate("{count} / {max}", { count: 3, max: 2000 })).toBe("3 / 2000");
  });

  it("CONTACT-03: throws on a missing value", () => {
    expect(() => formatTemplate("Hi {name}", {})).toThrow();
  });
});

describe("splitAtPlaceholder", () => {
  it("CONTACT-03: splits around the placeholder", () => {
    const [before, after] = splitAtPlaceholder(uiStrings.contact.failed, "email");
    expect(`${before}a@b.c${after}`).toBe(uiStrings.contact.failed.replace("{email}", "a@b.c"));
  });

  it("CONTACT-03: throws when the placeholder is missing or duplicated", () => {
    expect(() => splitAtPlaceholder("no placeholder", "email")).toThrow();
    expect(() => splitAtPlaceholder("{email} and {email}", "email")).toThrow();
  });
});
