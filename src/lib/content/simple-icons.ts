import "server-only";
import * as simpleIcons from "simple-icons";

let pathsBySlug: Map<string, string> | undefined;

export function simpleIconPath(slug: string): string | null {
  pathsBySlug ??= new Map(Object.values(simpleIcons).map((icon) => [icon.slug, icon.path]));
  return pathsBySlug.get(slug) ?? null;
}

export function simpleIconExists(slug: string): boolean {
  return simpleIconPath(slug) !== null;
}
