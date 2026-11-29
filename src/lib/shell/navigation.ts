import { uiStrings } from "@/lib/content/shared";

export type NavHref = "/" | "/projects" | "/about" | "/contact";

export type NavItem = { href: NavHref; label: string; prefetch: boolean };

const { nav } = uiStrings.shell;

// Built pages prefetch; the rest link to the 404 page until their spec lands (D-41).
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: nav.home, prefetch: true },
  { href: "/projects", label: nav.projects, prefetch: true },
  { href: "/about", label: nav.about, prefetch: false },
  { href: "/contact", label: nav.contact, prefetch: false },
];

/** Prefetch flag for any link to a nav route; the nav item is the single source (D-41). */
export function navPrefetch(href: NavHref): boolean {
  const item = NAV_ITEMS.find((candidate) => candidate.href === href);
  if (!item) throw new Error(`Unknown nav href: ${href}`);
  return item.prefetch;
}

const PROJECT_PREFIX = "/projects/";

export function currentNavHref(pathname: string, projectSlugs: readonly string[]): NavHref | null {
  const normalized = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const exact = NAV_ITEMS.find(({ href }) => href === normalized);
  if (exact) return exact.href;
  if (normalized.startsWith(PROJECT_PREFIX)) {
    const slug = normalized.slice(PROJECT_PREFIX.length);
    if (projectSlugs.includes(slug)) return "/projects";
  }
  return null;
}
