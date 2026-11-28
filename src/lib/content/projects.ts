import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import type { MDXContent } from "mdx/types";
import { KEBAB_CASE } from "./schemas";
import { ContentValidationError } from "./validate";

const MDX_EXTENSION = ".mdx";
const PROJECTS_DIRECTORY = "content/projects";

export type ProjectSource = { slug: string; source: string; frontmatter: unknown };

export function slugFromFileName(fileName: string): string {
  const slug = fileName.endsWith(MDX_EXTENSION) ? fileName.slice(0, -MDX_EXTENSION.length) : "";
  if (!KEBAB_CASE.test(slug)) {
    throw new ContentValidationError([
      `${PROJECTS_DIRECTORY}/${fileName}: file name must be a kebab-case slug followed by ${MDX_EXTENSION}`,
    ]);
  }
  return slug;
}

export async function readProjectSources(): Promise<ProjectSource[]> {
  const fileNames = (await readdir(path.join(process.cwd(), PROJECTS_DIRECTORY)))
    .filter((fileName) => fileName.endsWith(MDX_EXTENSION))
    .sort();
  return Promise.all(
    fileNames.map(async (fileName) => {
      const slug = slugFromFileName(fileName);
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
