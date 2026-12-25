import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/content";
import { siteUrl } from "@/lib/indexing";
import { sitemapEntries } from "@/lib/seo/sitemap";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Inlined by next.config.ts (D-56): `new Date()` is not allowed in a prerendered route.
  const buildDate = process.env.BUILD_DATE;
  if (!buildDate) throw new Error("BUILD_DATE is not set; next.config.ts must inline it");
  return sitemapEntries({
    origin: siteUrl({ SITE_URL: process.env.SITE_URL }),
    buildDate,
    projects: await getProjects(),
  });
}
