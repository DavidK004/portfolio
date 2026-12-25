import type {
  ContentGraph,
  Education,
  Experience,
  Profile,
  Project,
  Skill,
  SkillCategory,
} from "@/lib/content/schemas";

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    name: "Test Person",
    role: "Test Role",
    tagline: "A test tagline that is long enough to be a meta description.",
    about: "A test about paragraph.",
    status: { text: "Test status", availableForWork: false },
    avatar: { src: "/images/test/avatar.jpg", alt: "Test avatar" },
    photo: { src: "/images/test/photo.jpg", alt: "Test portrait" },
    email: "test@portfolio.example",
    socials: {
      github: "https://github.com/example",
      linkedin: "https://www.linkedin.com/in/example",
      telegram: "https://t.me/example",
    },
    cvPath: "/cv/test-cv.pdf",
    ...overrides,
  };
}

export function makeSkillCategory(id: string): SkillCategory {
  return { id, label: `Category ${id}` };
}

export function makeSkill(overrides: Partial<Skill> & { id: string }): Skill {
  return {
    name: `Skill ${overrides.id}`,
    category: "frontend",
    description: "A test skill",
    featured: false,
    order: 1,
    ...overrides,
  };
}

export function makeExperience(overrides: Partial<Experience> & { id: string }): Experience {
  return {
    employer: "Test Employer",
    employmentType: "full-time",
    position: "Test Position",
    start: "2025-01",
    end: "2025-06",
    highlights: ["Did a test thing."],
    tech: ["react"],
    ...overrides,
  };
}

export function makeEducation(overrides: Partial<Education> = {}): Education {
  return {
    id: "test-school",
    institution: "Test School",
    logo: { src: "/images/test/school.png", alt: "Test School logo" },
    field: "Test Field",
    startYear: 2020,
    endYear: 2023,
    description: "A test education description.",
    ...overrides,
  };
}

export function makeProject(overrides: Partial<Project> & { slug: string }): Project {
  return {
    title: `Project ${overrides.slug}`,
    summary: "A test project summary that is long enough to pass validation.",
    startedOn: "2025-01-15",
    finishedOn: "2025-03-15",
    tags: ["react"],
    contributors: [{ name: "Test Person", url: "https://github.com/example" }],
    links: { live: "https://example.com", repo: "https://github.com/example/repo" },
    cover: { src: "/images/test/cover.jpg", alt: "Test cover" },
    gallery: [],
    ...overrides,
  };
}

export function makeContentGraph(overrides: Partial<ContentGraph> = {}): ContentGraph {
  return {
    profile: makeProfile(),
    skillCategories: [makeSkillCategory("frontend"), makeSkillCategory("tools")],
    skills: [
      makeSkill({ id: "react", category: "frontend", featured: true, order: 1 }),
      makeSkill({ id: "typescript", category: "frontend", featured: true, order: 2 }),
      makeSkill({ id: "vitest", category: "tools", featured: true, order: 1 }),
      makeSkill({ id: "git", category: "tools", order: 2 }),
    ],
    experience: [makeExperience({ id: "test-job", tech: ["react", "typescript"] })],
    education: [makeEducation()],
    projects: [
      makeProject({ slug: "first-project", featured: true, tags: ["react", "typescript"] }),
      makeProject({ slug: "second-project", startedOn: "2025-04-01", tags: ["git"] }),
    ],
    ...overrides,
  };
}
