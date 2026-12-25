import { expect, test } from "vitest";
import {
  makeEducation,
  makeExperience,
  makeProfile,
  makeProject,
  makeSkill,
  makeSkillCategory,
} from "../../../tests/fixtures/content";
import {
  educationSchema,
  experienceSchema,
  profileSchema,
  projectFrontmatterSchema,
  skillCategorySchema,
  skillSchema,
} from "./schemas";
import { ContentValidationError, formatIssuePath, parseContent } from "./validate";

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(ContentValidationError);
    return (error as ContentValidationError).message;
  }
  throw new Error("expected parseContent to throw");
}

function expectFailure(schema: Parameters<typeof parseContent>[0], input: unknown, source: string, path: string) {
  const message = messageOf(() => parseContent(schema, input, source));
  expect(message).toContain(source);
  expect(message).toContain(path);
}

test("CONTENT-01: valid fixtures parse unchanged", () => {
  const profile = makeProfile();
  expect(parseContent(profileSchema, profile, "content/profile.ts")).toEqual(profile);
  const category = makeSkillCategory("frontend");
  expect(parseContent(skillCategorySchema, category, "content/skills.ts")).toEqual(category);
  const skill = makeSkill({ id: "react" });
  expect(parseContent(skillSchema, skill, "content/skills.ts")).toEqual(skill);
  const experience = makeExperience({ id: "job" });
  expect(parseContent(experienceSchema, experience, "content/experience.ts")).toEqual(experience);
  const ongoing = makeExperience({ id: "job", end: null });
  expect(parseContent(experienceSchema, ongoing, "content/experience.ts")).toEqual(ongoing);
  const education = makeEducation();
  expect(parseContent(educationSchema, education, "content/education.ts")).toEqual(education);
  const { slug: _slug, ...frontmatter } = makeProject({ slug: "demo" });
  void _slug;
  expect(parseContent(projectFrontmatterSchema, frontmatter, "content/projects/demo.mdx")).toEqual(frontmatter);
});

test("CONTENT-01: wrong type names the field path", () => {
  const profile = makeProfile();
  expectFailure(
    profileSchema,
    { ...profile, status: { ...profile.status, availableForWork: "no" } },
    "content/profile.ts",
    "status.availableForWork",
  );
});

test("CONTENT-01: missing required field", () => {
  const { email: _email, ...rest } = makeProfile();
  void _email;
  expectFailure(profileSchema, rest, "content/profile.ts", "email");
});

test("SEO-01: the tagline is the home meta description, so under 50 characters fails (49 fails, 50 passes)", () => {
  expect(() =>
    parseContent(profileSchema, makeProfile({ tagline: "a".repeat(50) }), "content/profile.ts"),
  ).not.toThrow();
  expectFailure(profileSchema, makeProfile({ tagline: "a".repeat(49) }), "content/profile.ts", "tagline");
});

test("CONTENT-01: over-long text (90 passes, 91 fails)", () => {
  expect(() =>
    parseContent(profileSchema, makeProfile({ tagline: "a".repeat(90) }), "content/profile.ts"),
  ).not.toThrow();
  expectFailure(profileSchema, makeProfile({ tagline: "a".repeat(91) }), "content/profile.ts", "tagline");
});

test("CONTENT-01: over-long array item", () => {
  expectFailure(
    experienceSchema,
    makeExperience({ id: "job", highlights: ["ok", "a".repeat(161)] }),
    "content/experience.ts",
    "highlights[1]",
  );
});

test("CONTENT-01: too many highlights", () => {
  expectFailure(
    experienceSchema,
    makeExperience({ id: "job", highlights: ["1", "2", "3", "4", "5"] }),
    "content/experience.ts",
    "highlights",
  );
});

test("CONTENT-01: bad date", () => {
  const { slug: _slug, ...frontmatter } = makeProject({ slug: "demo", startedOn: "2026-02-30" });
  void _slug;
  expectFailure(projectFrontmatterSchema, frontmatter, "content/projects/demo.mdx", "startedOn");
});

test("CONTENT-01: bad month", () => {
  expectFailure(experienceSchema, makeExperience({ id: "job", start: "2025-13" }), "content/experience.ts", "start");
});

test("CONTENT-01: non-https URL", () => {
  const profile = makeProfile();
  expectFailure(
    profileSchema,
    { ...profile, socials: { ...profile.socials, github: "http://github.com/x" } },
    "content/profile.ts",
    "socials.github",
  );
});

test("CONTENT-01: bad CV path", () => {
  expectFailure(profileSchema, makeProfile({ cvPath: "/files/cv.pdf" }), "content/profile.ts", "cvPath");
});

test("CONTENT-01: empty or whitespace alt", () => {
  const { slug: _slug, ...frontmatter } = makeProject({ slug: "demo" });
  void _slug;
  expectFailure(
    projectFrontmatterSchema,
    { ...frontmatter, cover: { ...frontmatter.cover, alt: "   " } },
    "content/projects/demo.mdx",
    "cover.alt",
  );
});

test("CONTENT-01: alt starting with 'image of'", () => {
  const profile = makeProfile();
  expectFailure(
    profileSchema,
    { ...profile, photo: { ...profile.photo, alt: "Image of David" } },
    "content/profile.ts",
    "photo.alt",
  );
});

test("CONTENT-01: unknown key", () => {
  const message = messageOf(() =>
    parseContent(skillSchema, { ...makeSkill({ id: "react" }), descripton: "typo" }, "content/skills.ts"),
  );
  expect(message).toContain("content/skills.ts");
  expect(message).toContain("descripton");
});

test("CONTENT-01: range order", () => {
  const { slug: _slug, ...frontmatter } = makeProject({
    slug: "demo",
    startedOn: "2026-03-01",
    finishedOn: "2026-02-01",
  });
  void _slug;
  expectFailure(projectFrontmatterSchema, frontmatter, "content/projects/demo.mdx", "finishedOn");
  expectFailure(
    experienceSchema,
    makeExperience({ id: "job", start: "2025-05", end: "2025-04" }),
    "content/experience.ts",
    "end",
  );
  expectFailure(educationSchema, makeEducation({ startYear: 2026, endYear: 2023 }), "content/education.ts", "endYear");
});

test("CONTENT-01: message lists one problem per issue", () => {
  const message = messageOf(() =>
    parseContent(profileSchema, { ...makeProfile(), tagline: 1, email: 2 }, "content/profile.ts"),
  );
  expect(message.startsWith("Invalid content:\n")).toBe(true);
  expect(message.split("\n")).toHaveLength(3);
});

test("CONTENT-01: formatIssuePath", () => {
  expect(formatIssuePath(["highlights", 2])).toBe("highlights[2]");
  expect(formatIssuePath(["socials", "github"])).toBe("socials.github");
  expect(formatIssuePath([])).toBe("(root)");
  expect(formatIssuePath([0, "name"])).toBe("[0].name");
});

test("SEO-01: a project summary under 50 characters fails, 50 passes", () => {
  const { slug: _slug, ...short } = makeProject({ slug: "demo", summary: "x".repeat(49) });
  void _slug;
  expectFailure(projectFrontmatterSchema, short, "content/projects/demo.mdx", "summary");
  const { slug: _slugOk, ...exact } = makeProject({ slug: "demo", summary: "x".repeat(50) });
  void _slugOk;
  expect(parseContent(projectFrontmatterSchema, exact, "content/projects/demo.mdx")).toEqual(exact);
});
