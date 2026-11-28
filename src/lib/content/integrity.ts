import type { ContentGraph } from "./schemas";
import { ContentValidationError } from "./validate";

export type { ContentGraph } from "./schemas";

export type IntegrityDependencies = {
  publicFileExists(publicPath: string): boolean;
  simpleIconExists(slug: string): boolean;
};

const FEATURED_SKILL_COUNT = 3;

// One problem per duplicated value, however many extra occurrences it has.
function duplicatesOf(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicated.add(value);
    seen.add(value);
  }
  return [...duplicated];
}

export function findIntegrityProblems(content: ContentGraph, dependencies: IntegrityDependencies): string[] {
  const problems: string[] = [];
  const skillIds = new Set(content.skills.map((skill) => skill.id));
  const categoryIds = new Set(content.skillCategories.map((category) => category.id));

  const checkImage = (source: string, publicPath: string): void => {
    if (!dependencies.publicFileExists(publicPath)) {
      problems.push(`${source}: file "${publicPath}" does not exist under public/`);
    }
  };

  // CONTENT-13: unique ids
  const uniqueness: Array<[string, string, string[]]> = [
    ["content/skills.ts#skillCategories", "skill category id", content.skillCategories.map((category) => category.id)],
    ["content/skills.ts", "skill id", content.skills.map((skill) => skill.id)],
    ["content/experience.ts", "experience id", content.experience.map((entry) => entry.id)],
    ["content/education.ts", "education id", content.education.map((entry) => entry.id)],
    ["content/projects", "project slug", content.projects.map((project) => project.slug)],
  ];
  for (const [source, label, values] of uniqueness) {
    for (const duplicate of duplicatesOf(values)) {
      problems.push(`${source}: duplicate ${label} "${duplicate}"`);
    }
  }

  // CONTENT-11: exactly 3 featured skills
  const featuredSkillCount = content.skills.filter((skill) => skill.featured).length;
  if (featuredSkillCount !== FEATURED_SKILL_COUNT) {
    problems.push(
      `content/skills.ts: exactly ${FEATURED_SKILL_COUNT} skills must be featured, found ${featuredSkillCount}`,
    );
  }

  // CONTENT-02: references to skills and categories
  for (const skill of content.skills) {
    if (!categoryIds.has(skill.category)) {
      problems.push(
        `content/skills.ts: skill "${skill.id}" has category "${skill.category}", which is not a skill category id`,
      );
    }
    if (skill.icon !== undefined) {
      if (skill.icon.startsWith("/")) {
        if (!skill.icon.endsWith(".svg")) {
          problems.push(`content/skills.ts: skill "${skill.id}" icon "${skill.icon}" must be an .svg file`);
        }
        checkImage(`content/skills.ts: skill "${skill.id}" icon`, skill.icon);
      } else if (!dependencies.simpleIconExists(skill.icon)) {
        problems.push(`content/skills.ts: skill "${skill.id}" icon "${skill.icon}" is not a Simple Icons slug`);
      }
    }
  }
  for (const entry of content.experience) {
    for (const tech of entry.tech) {
      if (!skillIds.has(tech)) {
        problems.push(`content/experience.ts: entry "${entry.id}" tech "${tech}" is not a skill id`);
      }
    }
  }
  for (const project of content.projects) {
    for (const tag of project.tags) {
      if (!skillIds.has(tag)) {
        problems.push(`content/projects/${project.slug}.mdx: tag "${tag}" is not a skill id`);
      }
    }
  }

  // CONTENT-03: at most one featured project
  const featuredProjects = content.projects.filter((project) => project.featured);
  if (featuredProjects.length > 1) {
    const slugs = featuredProjects.map((project) => `"${project.slug}"`).join(", ");
    problems.push(`content/projects: more than one project is featured (${slugs})`);
  }

  // CONTENT-10: referenced files exist
  const { profile } = content;
  checkImage("content/profile.ts: avatar", profile.avatar.src);
  checkImage("content/profile.ts: photo", profile.photo.src);
  checkImage("content/profile.ts: cvPath", profile.cvPath);
  for (const entry of content.experience) {
    if (entry.logo) checkImage(`content/experience.ts: entry "${entry.id}" logo`, entry.logo.src);
  }
  for (const entry of content.education) {
    checkImage(`content/education.ts: entry "${entry.id}" logo`, entry.logo.src);
  }
  for (const project of content.projects) {
    const source = `content/projects/${project.slug}.mdx`;
    checkImage(`${source}: cover`, project.cover.src);
    project.gallery.forEach((image, index) => {
      checkImage(`${source}: gallery[${index}]`, image.src);
    });
  }

  return problems;
}

export function assertContentIntegrity(content: ContentGraph, dependencies: IntegrityDependencies): void {
  const problems = findIntegrityProblems(content, dependencies);
  if (problems.length > 0) throw new ContentValidationError(problems);
}
