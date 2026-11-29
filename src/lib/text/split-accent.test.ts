import { describe, expect, it } from "vitest";
import { splitAccent } from "./split-accent";

describe("splitAccent", () => {
  it("HOME-01: splitAccent splits around the accent", () => {
    expect(splitAccent("Junior Frontend Developer", "Frontend")).toEqual({
      before: "Junior ",
      accent: "Frontend",
      after: " Developer",
    });
  });

  it("HOME-01: splitAccent handles an accent at the end", () => {
    expect(splitAccent("Hi, I'm David", "David")).toEqual({
      before: "Hi, I'm ",
      accent: "David",
      after: "",
    });
  });

  it("HOME-01: splitAccent throws when the accent is missing", () => {
    expect(() => splitAccent("Junior Backend Developer", "Frontend")).toThrow(/Accent "Frontend" not found/);
  });
});
