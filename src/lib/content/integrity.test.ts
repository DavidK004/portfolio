import { expect, test } from "vitest";
import {
  makeContentGraph,
  makeEducation,
  makeExperience,
  makeProfile,
  makeProject,
  makeSkill,
  makeSkillCategory,
} from "../../../tests/fixtures/content";
import { assertContentIntegrity, findIntegrityProblems } from "./integrity";
import type { IntegrityDependencies } from "./integrity";
import { ContentValidationError } from "./validate";

const known = new Set([
  "/images/test/avatar.jpg",
  "/images/test/photo.jpg",
  "/images/test/school.png",
  "/images/test/cover.jpg",
  "/cv/test-cv.pdf",
  "/images/test/logo.png",
  "/images/test/gallery.jpg",
  "/icons/custom.svg",
]);

const dependencies: IntegrityDependencies = {
  publicFileExists: (path) => known.has(path),
  simpleIconExists: (slug) => slug === "react",
};

test("CONTENT-02: default graph has no problems", () => {
  expect(findIntegrityProblems(makeContentGraph(), dependencies)).toEqual([]);
});

test("CONTENT-02: unknown project tag is named", () => {
  const graph = makeContentGraph({
    projects: [makeProject({ slug: "portfolio", featured: true, tags: ["reactt"] })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("reactt");
  expect(problems[0]).toContain("content/projects/portfolio.mdx");
});

test("CONTENT-02: unknown experience tech is named", () => {
  const graph = makeContentGraph({
    experience: [makeExperience({ id: "acme-job", tech: ["react", "reactt"] })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("reactt");
  expect(problems[0]).toContain("acme-job");
});

test("CONTENT-02: skill with unknown category", () => {
  const graph = makeContentGraph();
  graph.skills.push(makeSkill({ id: "docker", category: "devops" }));
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("devops");
  expect(problems[0]).toContain("docker");
});

test("CONTENT-03: two featured projects", () => {
  const graph = makeContentGraph({
    projects: [makeProject({ slug: "alpha", featured: true }), makeProject({ slug: "beta", featured: true })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("alpha");
  expect(problems[0]).toContain("beta");
});

test("CONTENT-03: one or zero featured projects is fine", () => {
  const one = makeContentGraph({
    projects: [makeProject({ slug: "alpha", featured: true }), makeProject({ slug: "beta" })],
  });
  const zero = makeContentGraph({
    projects: [makeProject({ slug: "alpha" }), makeProject({ slug: "beta" })],
  });
  expect(findIntegrityProblems(one, dependencies)).toEqual([]);
  expect(findIntegrityProblems(zero, dependencies)).toEqual([]);
});

test("CONTENT-10: missing image is named", () => {
  const graph = makeContentGraph({
    profile: makeProfile({ avatar: { src: "/images/missing/avatar.jpg", alt: "Avatar" } }),
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("/images/missing/avatar.jpg");
  expect(problems[0]).toContain("content/profile.ts");
});

test("CONTENT-10: every kind of referenced file is checked", () => {
  const graph = makeContentGraph({
    profile: makeProfile({
      photo: { src: "/missing/photo.jpg", alt: "Photo" },
      cvPath: "/cv/missing.pdf",
    }),
    experience: [makeExperience({ id: "job", logo: { src: "/missing/job-logo.png" } })],
    education: [makeEducation({ logo: { src: "/missing/school.png", alt: "School" } })],
    projects: [
      makeProject({
        slug: "alpha",
        cover: { src: "/missing/cover.jpg", alt: "Cover" },
        gallery: [
          { src: "/images/test/gallery.jpg", alt: "Fine" },
          { src: "/missing/gallery.jpg", alt: "Gone" },
        ],
      }),
    ],
  });
  graph.skills.push(makeSkill({ id: "custom", icon: "/missing/custom.svg" }));
  const message = findIntegrityProblems(graph, dependencies).join("\n");
  for (const path of [
    "/missing/photo.jpg",
    "/cv/missing.pdf",
    "/missing/job-logo.png",
    "/missing/school.png",
    "/missing/cover.jpg",
    "/missing/gallery.jpg",
    "/missing/custom.svg",
  ]) {
    expect(message).toContain(path);
  }
  expect(message).not.toContain("/images/test/gallery.jpg");
});

test("CONTENT-10: local skill icon that exists and is .svg passes", () => {
  const graph = makeContentGraph();
  graph.skills.push(makeSkill({ id: "custom", icon: "/icons/custom.svg" }));
  expect(findIntegrityProblems(graph, dependencies)).toEqual([]);
});

test("CONTENT-10: local skill icon must be .svg", () => {
  const graph = makeContentGraph();
  graph.skills.push(makeSkill({ id: "custom", icon: "/images/test/avatar.jpg" }));
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(".svg");
});

test("CONTENT-10: unknown Simple Icons slug", () => {
  const graph = makeContentGraph();
  graph.skills.push(makeSkill({ id: "docker", icon: "notanicon" }));
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("notanicon");

  const valid = makeContentGraph();
  valid.skills.push(makeSkill({ id: "docker", icon: "react" }));
  expect(findIntegrityProblems(valid, dependencies)).toEqual([]);
});

test("CONTENT-11: featured skill count must be exactly 3", () => {
  const withFeatured = (count: number) => {
    const graph = makeContentGraph();
    graph.skills.forEach((skill, index) => {
      skill.featured = index < count;
    });
    return findIntegrityProblems(graph, dependencies);
  };
  for (const count of [2, 4]) {
    const problems = withFeatured(count);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("exactly 3");
    expect(problems[0]).toContain(`found ${count}`);
  }
  expect(withFeatured(3)).toEqual([]);
});

test("CONTENT-13: duplicate skill id", () => {
  const graph = makeContentGraph();
  graph.skills.push(makeSkill({ id: "git" }));
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain('"git"');
});

test("CONTENT-13: duplicate skill category id", () => {
  const graph = makeContentGraph({
    skillCategories: [makeSkillCategory("frontend"), makeSkillCategory("tools"), makeSkillCategory("tools")],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("content/skills.ts#skillCategories");
  expect(problems[0]).toContain('"tools"');
});

test("CONTENT-13: duplicate experience id", () => {
  const graph = makeContentGraph({
    experience: [makeExperience({ id: "job" }), makeExperience({ id: "job" })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain('"job"');
});

test("CONTENT-13: duplicate education id", () => {
  const graph = makeContentGraph({
    education: [makeEducation({ id: "uni" }), makeEducation({ id: "uni" })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain('"uni"');
});

test("CONTENT-13: duplicate project slug", () => {
  const graph = makeContentGraph({
    projects: [makeProject({ slug: "same" }), makeProject({ slug: "same" })],
  });
  const problems = findIntegrityProblems(graph, dependencies);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain('"same"');
});

test("CONTENT-13: a value repeated three times is reported once", () => {
  const graph = makeContentGraph({
    experience: [makeExperience({ id: "job" }), makeExperience({ id: "job" }), makeExperience({ id: "job" })],
  });
  expect(findIntegrityProblems(graph, dependencies)).toHaveLength(1);
});

test("CONTENT-02: all problems are reported together", () => {
  const graph = makeContentGraph({
    profile: makeProfile({ avatar: { src: "/images/missing/avatar.jpg", alt: "Avatar" } }),
    projects: [makeProject({ slug: "portfolio", featured: true, tags: ["reactt"] })],
  });
  expect(findIntegrityProblems(graph, dependencies)).toHaveLength(2);
  expect(() => assertContentIntegrity(graph, dependencies)).toThrow(ContentValidationError);
  expect(() => assertContentIntegrity(graph, dependencies)).toThrow(
    /reactt[\s\S]*avatar\.jpg|avatar\.jpg[\s\S]*reactt/,
  );
  expect(() => assertContentIntegrity(makeContentGraph(), dependencies)).not.toThrow();
});
