import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import type { MDXContent } from "mdx/types";
import { KEBAB_CASE } from "./schemas";
import { ContentValidationError } from "./validate";

const MDX_EXTENSION = ".mdx";
const PROJECTS_DIRECTORY = "content/projects";

export type ProjectSource = { slug: string; source: string; frontmatter: unknown };

function fileNameProblem(fileName: string): string | undefined {
  const slug = fileName.endsWith(MDX_EXTENSION) ? fileName.slice(0, -MDX_EXTENSION.length) : "";
  return KEBAB_CASE.test(slug)
    ? undefined
    : `${PROJECTS_DIRECTORY}/${fileName}: file name must be a kebab-case slug followed by ${MDX_EXTENSION}`;
}

export function slugFromFileName(fileName: string): string {
  const problem = fileNameProblem(fileName);
  if (problem !== undefined) throw new ContentValidationError([problem]);
  return fileName.slice(0, -MDX_EXTENSION.length);
}

/** Validates every file name first, so one error lists all the invalid ones. */
export function slugsFromFileNames(fileNames: string[]): string[] {
  const problems = fileNames.flatMap((fileName) => fileNameProblem(fileName) ?? []);
  if (problems.length > 0) throw new ContentValidationError(problems);
  return fileNames.map(slugFromFileName);
}

export async function readProjectSources(): Promise<ProjectSource[]> {
  const fileNames = (await readdir(path.join(process.cwd(), PROJECTS_DIRECTORY)))
    .filter((fileName) => fileName.endsWith(MDX_EXTENSION))
    .sort();
  const slugs = slugsFromFileNames(fileNames);
  return Promise.all(
    slugs.map(async (slug) => {
      const projectModule = await import(`../../../content/projects/${slug}.mdx`);
      return {
        slug,
        source: `${PROJECTS_DIRECTORY}/${slug}.mdx`,
        frontmatter: projectModule.frontmatter as unknown,
      };
    }),
  );
}

export async function loadProjectBody(slug: string): Promise<MDXContent> {
  const projectModule = await import(`../../../content/projects/${slug}.mdx`);
  return projectModule.default as MDXContent;
}
