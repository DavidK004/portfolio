import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { education } from "../../../content/education";
import { experience } from "../../../content/experience";
import { profile } from "../../../content/profile";
import { skillCategories, skills } from "../../../content/skills";
import { assertContentIntegrity } from "./integrity";
import { findBodyHeadingProblems, readProjectSources } from "./projects";
import {
  educationSchema,
  experienceSchema,
  profileSchema,
  projectFrontmatterSchema,
  skillCategorySchema,
  skillSchema,
  type ContentGraph,
  type Project,
} from "./schemas";
import { simpleIconExists } from "./simple-icons";
import { ContentValidationError, parseContent } from "./validate";

let contentPromise: Promise<ContentGraph> | undefined;

/**
 * Validates every content source and checks cross-references. Not cached by Next (D-40): the single
 * `"use cache"` boundary lives in `index.ts`. The promise is memoized for the process and cleared on
 * rejection, so a fixed content file is picked up on the next call.
 */
export function loadContent(): Promise<ContentGraph> {
  contentPromise ??= buildContentGraph().catch((error: unknown) => {
    contentPromise = undefined;
    throw error;
  });
  return contentPromise;
}

async function buildContentGraph(): Promise<ContentGraph> {
  const problems: string[] = [];

  // Runs one parse and keeps its validation problems, so a single failure lists every invalid source.
  function recordProblems(error: unknown): void {
    if (!(error instanceof ContentValidationError)) throw error;
    problems.push(...error.problems);
  }

  function collect<Value>(parse: () => Value): Value | undefined {
    try {
      return parse();
    } catch (error) {
      recordProblems(error);
      return undefined;
    }
  }

  const parsedProfile = collect(() => parseContent(profileSchema, profile, "content/profile.ts"));
  const parsedCategories = collect(() =>
    parseContent(skillCategorySchema.array(), skillCategories, "content/skills.ts#skillCategories"),
  );
  const parsedSkills = collect(() => parseContent(skillSchema.array(), skills, "content/skills.ts#skills"));
  const parsedExperience = collect(() => parseContent(experienceSchema.array(), experience, "content/experience.ts"));
  const parsedEducation = collect(() => parseContent(educationSchema.array(), education, "content/education.ts"));

  // Invalid file names join the other problems instead of aborting the load.
  const projectSources = await readProjectSources().catch((error: unknown) => {
    recordProblems(error);
    return [];
  });
  const projects: Project[] = [];
  for (const { slug, source, frontmatter, mdxText } of projectSources) {
    problems.push(...findBodyHeadingProblems(source, mdxText));
    const parsedFrontmatter = collect(() => parseContent(projectFrontmatterSchema, frontmatter, source));
    if (parsedFrontmatter !== undefined) projects.push({ ...parsedFrontmatter, slug });
  }

  if (
    problems.length > 0 ||
    parsedProfile === undefined ||
    parsedCategories === undefined ||
    parsedSkills === undefined ||
    parsedExperience === undefined ||
    parsedEducation === undefined
  ) {
    throw new ContentValidationError(problems);
  }

  const graph: ContentGraph = {
    profile: parsedProfile,
    skillCategories: parsedCategories,
    skills: parsedSkills,
    experience: parsedExperience,
    education: parsedEducation,
    projects,
  };

  assertContentIntegrity(graph, {
    publicFileExists: (publicPath) => existsSync(path.join(process.cwd(), "public", publicPath)),
    simpleIconExists,
  });

  return graph;
}
