// Pure helpers for src/proxy.ts (D-54). No Node or Next imports, because the proxy bundle must stay small.

// The `__` prefix makes this a private App Router folder, so it can never become a route.
export const UNKNOWN_PROJECT_REWRITE = "/__unknown-project";

const PROJECTS_PREFIX = "/projects/";

/** True when the first segment after `/projects/` exists and isn't a known slug (case-sensitive). */
export function isUnknownProjectPath(pathname: string, knownSlugs: readonly string[]): boolean {
  if (!pathname.startsWith(PROJECTS_PREFIX)) return false;
  const [slug] = pathname.slice(PROJECTS_PREFIX.length).split("/");
  return slug !== "" && !knownSlugs.includes(slug);
}
