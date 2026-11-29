import type { Experience, Project, Skill, SkillCategory } from "./schemas";

export function sortProjects(projects: Project[]): Project[] {
  return projects.toSorted((first, second) => {
    if (first.startedOn !== second.startedOn) {
      return first.startedOn < second.startedOn ? 1 : -1;
    }
    return first.title.localeCompare(second.title, "en");
  });
}

export function pickFeaturedProject(projects: Project[]): Project | null {
  const sorted = sortProjects(projects);
  return sorted.find((project) => project.featured === true) ?? sorted[0] ?? null;
}

export function pickNonFeaturedProjects(projects: Project[]): Project[] {
  const featured = pickFeaturedProject(projects);
  return sortProjects(projects).filter((project) => project !== featured);
}

export function pickOtherProjects(projects: Project[], slug: string, limit: number): Project[] {
  if (!projects.some((project) => project.slug === slug)) {
    throw new Error(`Unknown project slug: ${slug}`);
  }
  return sortProjects(projects)
    .filter((project) => project.slug !== slug)
    .slice(0, limit);
}

export function sortExperience(entries: Experience[]): Experience[] {
  return entries.toSorted((first, second) => (first.start === second.start ? 0 : first.start < second.start ? 1 : -1));
}

function categoryPosition(categories: SkillCategory[], categoryId: string): number {
  return categories.findIndex((category) => category.id === categoryId);
}

export function sortSkills(skills: Skill[], categories: SkillCategory[]): Skill[] {
  return skills.toSorted(
    (first, second) =>
      categoryPosition(categories, first.category) - categoryPosition(categories, second.category) ||
      first.order - second.order,
  );
}

export function skillsInCategory(skills: Skill[], categories: SkillCategory[], categoryId: string): Skill[] {
  if (categoryPosition(categories, categoryId) === -1) {
    throw new Error(`Unknown skill category: ${categoryId}`);
  }
  return skills
    .filter((skill) => skill.category === categoryId)
    .toSorted((first, second) => first.order - second.order);
}

export function nonEmptyCategories(categories: SkillCategory[], skills: Skill[]): SkillCategory[] {
  return categories.filter((category) => skills.some((skill) => skill.category === category.id));
}

export function pickFeaturedSkills(skills: Skill[], categories: SkillCategory[]): Skill[] {
  return sortSkills(skills, categories).filter((skill) => skill.featured);
}

export function pickSkillsByIds(skills: Skill[], ids: readonly string[]): Skill[] {
  const skillsById = new Map(skills.map((skill) => [skill.id, skill]));
  return ids.map((id) => {
    const skill = skillsById.get(id);
    if (!skill) throw new Error(`Unknown skill id: ${id}`);
    return skill;
  });
}
