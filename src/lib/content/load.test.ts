import { beforeEach, describe, expect, it, vi } from "vitest";

// Overrides for individual content sources; `undefined` means "use the real module".
const overrides = vi.hoisted(() => ({
  profile: undefined as unknown,
  skills: undefined as unknown,
  projectFrontmatter: undefined as unknown,
  projectFileNameProblems: undefined as string[] | undefined,
  projectMdxText: undefined as string | undefined,
}));

vi.mock("../../../content/profile", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../content/profile")>();
  return {
    get profile() {
      return overrides.profile ?? actual.profile;
    },
  };
});

vi.mock("../../../content/skills", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../content/skills")>();
  return {
    skillCategories: actual.skillCategories,
    get skills() {
      return overrides.skills ?? actual.skills;
    },
  };
});

vi.mock("./projects", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./projects")>();
  return {
    ...actual,
    readProjectSources: async () => {
      if (overrides.projectFileNameProblems !== undefined) {
        const { ContentValidationError } = await import("./validate");
        throw new ContentValidationError(overrides.projectFileNameProblems);
      }
      return (await actual.readProjectSources()).map((projectSource) => ({
        ...projectSource,
        frontmatter: overrides.projectFrontmatter ?? projectSource.frontmatter,
        mdxText: overrides.projectMdxText ?? projectSource.mdxText,
      }));
    },
  };
});

// A fresh module graph per test, so no memoized graph leaks between tests.
async function freshLoader() {
  vi.resetModules();
  const { loadContent } = await import("./load");
  const { ContentValidationError } = await import("./validate");
  return { loadContent, ContentValidationError };
}

describe("loadContent", () => {
  beforeEach(() => {
    overrides.profile = undefined;
    overrides.skills = undefined;
    overrides.projectFrontmatter = undefined;
    overrides.projectFileNameProblems = undefined;
    overrides.projectMdxText = undefined;
  });

  it("DETAIL-05: a project body with an h1 or h2 heading fails the load, naming the file", async () => {
    overrides.projectMdxText = "export const frontmatter = {};\n\n## About\n";
    const { loadContent, ContentValidationError } = await freshLoader();

    const error: unknown = await loadContent().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ContentValidationError);
    const { problems } = error as InstanceType<typeof ContentValidationError>;
    expect(problems).toEqual([expect.stringMatching(/^content\/projects\/portfolio\.mdx: line 3: /)]);
  });

  it("Review Focus: one failure lists the problems of every invalid source", async () => {
    overrides.profile = { name: "David Katrinka" };
    overrides.skills = [{ id: "Not Kebab" }];
    overrides.projectFrontmatter = { title: "Portfolio" };
    const { loadContent, ContentValidationError } = await freshLoader();

    const error: unknown = await loadContent().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ContentValidationError);
    const { problems } = error as InstanceType<typeof ContentValidationError>;
    expect(problems.some((problem) => problem.startsWith("content/profile.ts at "))).toBe(true);
    expect(problems.some((problem) => problem.startsWith("content/skills.ts#skills at [0]"))).toBe(true);
    expect(problems.some((problem) => problem.startsWith("content/projects/portfolio.mdx at "))).toBe(true);
  });

  it("Review Focus: an invalid project file name is combined with other content problems", async () => {
    overrides.profile = { name: "David Katrinka" };
    overrides.projectFileNameProblems = ["content/projects/Bad Name.mdx: file name must be a kebab-case slug"];
    const { loadContent, ContentValidationError } = await freshLoader();

    const error: unknown = await loadContent().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ContentValidationError);
    const { problems } = error as InstanceType<typeof ContentValidationError>;
    expect(problems.some((problem) => problem.includes("Bad Name.mdx"))).toBe(true);
    expect(problems.some((problem) => problem.startsWith("content/profile.ts at "))).toBe(true);
  });

  it("memoizes the graph and clears the memo after a rejection", async () => {
    overrides.profile = {};
    const { loadContent, ContentValidationError } = await freshLoader();

    await expect(loadContent()).rejects.toThrow(ContentValidationError);

    overrides.profile = undefined;
    const graph = await loadContent();
    expect(graph.profile.name).toBe("David Katrinka");
    expect(await loadContent()).toBe(graph);
  });
});
