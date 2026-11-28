import "server-only";
import iconData from "simple-icons/icons.json";
import { getIconSlug } from "simple-icons/sdk";

let knownSlugs: Set<string> | undefined;

export function simpleIconExists(slug: string): boolean {
  knownSlugs ??= new Set(iconData.map((icon) => getIconSlug(icon)));
  return knownSlugs.has(slug);
}
