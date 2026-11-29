import "server-only";
import type { MDXContent } from "mdx/types";
import { cacheLife } from "next/cache";
import { loadContent } from "./load";
import { loadProjectBody } from "./projects";
import type { ContentGraph, Education, Experience, Profile, Project, Skill, SkillCategory } from "./schemas";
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

export * from "./shared";
export { simpleIconPath } from "./simple-icons";

// The one cache boundary for content (D-40). Everything below derives from it with pure helpers.
async function getContentGraph(): Promise<ContentGraph> {
  "use cache";
  cacheLife("max");
  return loadContent();
}

export async function getProfile(): Promise<Profile> {
  return (await getContentGraph()).profile;
}

export async function getSkillCategories(): Promise<SkillCategory[]> {
  const { skillCategories, skills } = await getContentGraph();
  return nonEmptyCategories(skillCategories, skills);
}

export async function getSkills(category?: string): Promise<Skill[]> {
  const { skillCategories, skills } = await getContentGraph();
  return category === undefined
    ? sortSkills(skills, skillCategories)
    : skillsInCategory(skills, skillCategories, category);
}

export async function getFeaturedSkills(): Promise<Skill[]> {
  const { skillCategories, skills } = await getContentGraph();
  return pickFeaturedSkills(skills, skillCategories);
}

export async function getSkillsByIds(ids: readonly string[]): Promise<Skill[]> {
  return pickSkillsByIds((await getContentGraph()).skills, ids);
}

export async function getExperience(): Promise<Experience[]> {
  return sortExperience((await getContentGraph()).experience);
}

export async function getEducation(): Promise<Education[]> {
  return (await getContentGraph()).education;
}

export async function getProjects(): Promise<Project[]> {
  return sortProjects((await getContentGraph()).projects);
}

export async function getFeaturedProject(): Promise<Project | null> {
  return pickFeaturedProject((await getContentGraph()).projects);
}

export async function getNonFeaturedProjects(): Promise<Project[]> {
  return pickNonFeaturedProjects((await getContentGraph()).projects);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  return (await getContentGraph()).projects.find((project) => project.slug === slug) ?? null;
}

export async function getOtherProjects(slug: string, limit = 4): Promise<Project[]> {
  return pickOtherProjects((await getContentGraph()).projects, slug, limit);
}

// Not cached: an MDX component is a function, so it can't be a `use cache` return value (D-40).
export async function getProjectBody(slug: string): Promise<MDXContent> {
  const { projects } = await getContentGraph();
  if (!projects.some((project) => project.slug === slug)) {
    throw new Error(`Unknown project slug: ${slug}`);
  }
  return loadProjectBody(slug);
}
