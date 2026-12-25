// Pure helpers for src/proxy.ts (D-54). No Node or Next imports, because the proxy bundle must stay small.

// The `__` prefix makes this a private App Router folder, so it can never become a route.
export const UNKNOWN_PROJECT_REWRITE = "/__unknown-project";

const PROJECTS_PREFIX = "/projects/";

// The /projects index's own social image (`src/app/projects/opengraph-image.tsx`). Next serves it at exactly this path;
// its hash is a query string. Any other `opengraph-image-…` segment is an unknown slug.
const INDEX_IMAGE_SEGMENT = "opengraph-image";

/** True when the first segment after `/projects/` exists and isn't a known slug (case-sensitive). */
export function isUnknownProjectPath(pathname: string, knownSlugs: readonly string[]): boolean {
  if (!pathname.startsWith(PROJECTS_PREFIX)) return false;
  const [slug, ...rest] = pathname.slice(PROJECTS_PREFIX.length).split("/");
  if (rest.length === 0 && slug === INDEX_IMAGE_SEGMENT) return false;
  return slug !== "" && !knownSlugs.includes(slug);
}
