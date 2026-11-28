import { describe, expect, it } from "vitest";
import { getExperience, getFeaturedProject, getFeaturedSkills, getProjectBySlug } from "./index";
import { loadContent } from "./load";

describe("real content", () => {
  it("CONTENT-10: the real content validates and every referenced file exists", async () => {
    await expect(loadContent()).resolves.toBeDefined();
  });

  it("CONTENT-11: featured skills are React, TypeScript and TanStack Query", async () => {
    expect((await getFeaturedSkills()).map(({ id }) => id)).toEqual(["react", "typescript", "tanstack-query"]);
  });

  it("CONTENT-04: the featured project is the portfolio", async () => {
    expect((await getFeaturedProject())?.slug).toBe("portfolio");
  });

  it("CONTENT-14: experience starts with the current HTEC role", async () => {
    expect((await getExperience())[0]?.id).toBe("htec-junior-software-engineer");
  });

  it("getProjectBySlug returns null for an unknown slug", async () => {
    await expect(getProjectBySlug("does-not-exist")).resolves.toBeNull();
  });
});
