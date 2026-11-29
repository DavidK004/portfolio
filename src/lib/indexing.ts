// Search indexing follows ALLOW_INDEXING (seo-analytics.md → robots, D-13). Only the exact string "true" turns it on,
// like HSTS (D-37), so a typo keeps the site out of search results rather than in.
import type { Metadata, MetadataRoute } from "next";

type IndexingEnv = { ALLOW_INDEXING?: string; SITE_URL?: string };

const DEFAULT_SITE_URL = "https://portfolio.example";

export function isIndexingAllowed(env: IndexingEnv): boolean {
  return env.ALLOW_INDEXING === "true";
}

export function robotsRules(env: IndexingEnv): MetadataRoute.Robots {
  if (!isIndexingAllowed(env)) return { rules: { userAgent: "*", disallow: "/" } };
  const siteUrl = (env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${siteUrl}/sitemap.xml` };
}

/** Root-layout `robots` metadata: `noindex, nofollow` on every page while indexing is off. */
export function robotsMetadata(env: IndexingEnv): Metadata["robots"] {
  return isIndexingAllowed(env) ? undefined : { index: false, follow: false };
}
