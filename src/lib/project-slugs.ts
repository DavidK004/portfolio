import { readdirSync } from "node:fs";

// Imported by next.config.ts, so it can't use `server-only` or the content layer (D-54). File-name validation stays in
// the content layer, which fails the build on a bad name.
const MDX_EXTENSION = ".mdx";

export function readProjectSlugs(projectsDirectory: string): string[] {
  return readdirSync(projectsDirectory)
    .filter((fileName) => fileName.endsWith(MDX_EXTENSION))
    .map((fileName) => fileName.slice(0, -MDX_EXTENSION.length))
    .sort();
}
