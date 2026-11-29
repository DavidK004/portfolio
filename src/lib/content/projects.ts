import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { MDXContent } from "mdx/types";
import { KEBAB_CASE } from "./schemas";
import { ContentValidationError } from "./validate";

const MDX_EXTENSION = ".mdx";
const PROJECTS_DIRECTORY = "content/projects";

/** `mdxText` is the file's raw text, for checks the compiled module can't answer. */
export type ProjectSource = { slug: string; source: string; frontmatter: unknown; mdxText: string };

// CommonMark: up to 3 spaces of indent, then `#` or `##` followed by a space, a tab or the end of the line.
const PAGE_LEVEL_HEADING = /^ {0,3}#{1,2}(?:[ \t]|$)/;
// A code fence opener: 3 or more backticks or tildes.
const CODE_FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * The page owns `h1` (project title) and `h2` ("About the project"), so a body heading must be `###` or deeper
 * (project-detail.md → Behavior). Lines inside fenced code blocks are ignored.
 */
export function findBodyHeadingProblems(source: string, mdxText: string): string[] {
  const problems: string[] = [];
  let openFence: string | undefined;
  mdxText.split(/\r?\n/).forEach((line, index) => {
    const fence = CODE_FENCE.exec(line)?.[1];
    if (openFence === undefined) {
      if (fence !== undefined) openFence = fence;
      else if (PAGE_LEVEL_HEADING.test(line)) {
        problems.push(
          `${source}: line ${index + 1}: body headings must be ### or deeper; # and ## are reserved for the page`,
        );
      }
    } else if (fence !== undefined && fence[0] === openFence[0] && fence.length >= openFence.length) {
      // A closing fence uses the opener's character, at least as many times, and nothing else on the line.
      if (line.trim() === fence) openFence = undefined;
    }
  });
  return problems;
}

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
      const source = `${PROJECTS_DIRECTORY}/${slug}.mdx`;
      const [projectModule, mdxText] = await Promise.all([
        import(`../../../content/projects/${slug}.mdx`),
        readFile(path.join(process.cwd(), source), "utf8"),
      ]);
      return { slug, source, frontmatter: projectModule.frontmatter as unknown, mdxText };
    }),
  );
}

export async function loadProjectBody(slug: string): Promise<MDXContent> {
  const projectModule = await import(`../../../content/projects/${slug}.mdx`);
  return projectModule.default as MDXContent;
}
