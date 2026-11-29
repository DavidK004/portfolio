import { expect, test } from "vitest";

import { makeExperience, makeProject, makeSkill, makeSkillCategory } from "../../../tests/fixtures/content";
import {
  nonEmptyCategories,
  pickFeaturedProject,
  pickFeaturedSkills,
  pickNonFeaturedProjects,
  pickOtherProjects,
  pickSkillsByIds,
  skillsInCategory,
  sortExperience,
  sortProjects,
  sortSkills,
} from "./select";

const slugs = (projects: { slug: string }[]) => projects.map((project) => project.slug);

test("CONTENT-04: returns the flagged project even when it is not the newest", () => {
  const older = makeProject({ slug: "older", startedOn: "2024-01-01", featured: true });
  const newer = makeProject({ slug: "newer", startedOn: "2026-01-01" });
  expect(pickFeaturedProject([newer, older])).toBe(older);
});

test("CONTENT-04: falls back to the newest project when none is flagged", () => {
  const older = makeProject({ slug: "older", startedOn: "2024-01-01" });
  const newer = makeProject({ slug: "newer", startedOn: "2026-01-01" });
  expect(pickFeaturedProject([older, newer])).toBe(newer);
});

test("CONTENT-04: returns null for no projects", () => {
  expect(pickFeaturedProject([])).toBeNull();
});

test("CONTENT-04: with several flagged projects returns the first in sort order", () => {
  const older = makeProject({ slug: "older", startedOn: "2024-01-01", featured: true });
  const newer = makeProject({ slug: "newer", startedOn: "2026-01-01", featured: true });
  expect(pickFeaturedProject([older, newer])).toBe(newer);
});

test("CONTENT-05: sorts newest first, ties by title ascending, without mutating input", () => {
  const input = [
    makeProject({ slug: "a", startedOn: "2025-01-01", title: "Beta" }),
    makeProject({ slug: "b", startedOn: "2026-03-01", title: "Zed" }),
    makeProject({ slug: "c", startedOn: "2025-01-01", title: "Alpha" }),
  ];
  const copy = structuredClone(input);
  expect(slugs(sortProjects(input))).toEqual(["b", "c", "a"]);
  expect(input).toEqual(copy);
});

test("CONTENT-06: non-featured returns the others in sort order", () => {
  const projects = [
    makeProject({ slug: "p1", startedOn: "2025-01-01" }),
    makeProject({ slug: "p2", startedOn: "2025-03-01", featured: true }),
    makeProject({ slug: "p3", startedOn: "2025-02-01" }),
  ];
  expect(slugs(pickNonFeaturedProjects(projects))).toEqual(["p3", "p1"]);
});

test("CONTENT-06: returns [] for one or zero projects", () => {
  expect(pickNonFeaturedProjects([makeProject({ slug: "only" })])).toEqual([]);
  expect(pickNonFeaturedProjects([])).toEqual([]);
});

test("CONTENT-06: with none flagged returns everything except the newest", () => {
  const projects = [
    makeProject({ slug: "p1", startedOn: "2025-01-01" }),
    makeProject({ slug: "p2", startedOn: "2025-03-01" }),
    makeProject({ slug: "p3", startedOn: "2025-02-01" }),
  ];
  expect(slugs(pickNonFeaturedProjects(projects))).toEqual(["p3", "p1"]);
});

const sixProjects = () =>
  [1, 2, 3, 4, 5, 6].map((number) => makeProject({ slug: `p${number}`, startedOn: `2025-0${number}-01` }));

test("CONTENT-07: excludes the slug, respects the limit, newest first", () => {
  const result = pickOtherProjects(sixProjects(), "p3", 4);
  expect(slugs(result)).toEqual(["p6", "p5", "p4", "p2"]);
});

test("CONTENT-07: a limit larger than available returns all others", () => {
  expect(pickOtherProjects(sixProjects(), "p3", 20)).toHaveLength(5);
});

test("CONTENT-07: throws for an unknown slug", () => {
  expect(() => pickOtherProjects(sixProjects(), "unknown-slug", 4)).toThrow(/unknown-slug/);
});

test("CONTENT-14: sorts experience newest first by start", () => {
  const input = [
    makeExperience({ id: "a", start: "2025-09" }),
    makeExperience({ id: "b", start: "2026-04" }),
    makeExperience({ id: "c", start: "2025-11" }),
  ];
  const copy = structuredClone(input);
  expect(sortExperience(input).map((entry) => entry.id)).toEqual(["b", "c", "a"]);
  expect(input).toEqual(copy);
});

const categories = [
  makeSkillCategory("frontend"),
  makeSkillCategory("backend"),
  makeSkillCategory("empty"),
  makeSkillCategory("tools"),
];
const skills = [
  makeSkill({ id: "git", category: "tools", order: 1 }),
  makeSkill({ id: "node", category: "backend", order: 1 }),
  makeSkill({ id: "ts", category: "frontend", order: 2, featured: true }),
  makeSkill({ id: "react", category: "frontend", order: 1, featured: true }),
  makeSkill({ id: "vitest", category: "tools", order: 2, featured: true }),
];

test("CONTENT-15: skillsInCategory sorts by order", () => {
  expect(skillsInCategory(skills, categories, "frontend").map((skill) => skill.id)).toEqual(["react", "ts"]);
});

test("CONTENT-15: a known empty category returns []", () => {
  expect(skillsInCategory(skills, categories, "empty")).toEqual([]);
});

test("CONTENT-15: an unknown category id throws", () => {
  expect(() => skillsInCategory(skills, categories, "nope")).toThrow(/nope/);
});

test("CONTENT-15: nonEmptyCategories drops empty ones, keeping declared order", () => {
  expect(nonEmptyCategories(categories, skills).map((category) => category.id)).toEqual([
    "frontend",
    "backend",
    "tools",
  ]);
});

test("CONTENT-15: sortSkills orders by category then order; featured keeps that order", () => {
  expect(sortSkills(skills, categories).map((skill) => skill.id)).toEqual(["react", "ts", "node", "git", "vitest"]);
  expect(pickFeaturedSkills(skills, categories).map((skill) => skill.id)).toEqual(["react", "ts", "vitest"]);
});

test("pickSkillsByIds returns skills in the order of the ids", () => {
  const [first, second, third] = [makeSkill({ id: "a" }), makeSkill({ id: "b" }), makeSkill({ id: "c" })];
  expect(pickSkillsByIds([first, second, third], ["c", "a"])).toEqual([third, first]);
});

test("pickSkillsByIds with no ids returns []", () => {
  expect(pickSkillsByIds([makeSkill({ id: "a" })], [])).toEqual([]);
});

test("pickSkillsByIds throws on an unknown id, naming it", () => {
  expect(() => pickSkillsByIds([makeSkill({ id: "a" })], ["nope"])).toThrow(/Unknown skill id: nope/);
});
