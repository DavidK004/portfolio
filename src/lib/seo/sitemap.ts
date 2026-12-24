import type { MetadataRoute } from "next";
import type { Project } from "@/lib/content";

type SitemapInput = {
  origin: string;
  buildDate: string;
  projects: Pick<Project, "slug" | "startedOn" | "finishedOn">[];
};

const STATIC_PATHS = ["", "/projects", "/about", "/contact"];

/** The home URL is the bare origin, the same as its canonical. Project pages are dated by their last milestone. */
export function sitemapEntries({ origin, buildDate, projects }: SitemapInput): MetadataRoute.Sitemap {
  return [
    ...STATIC_PATHS.map((path) => ({ url: `${origin}${path}`, lastModified: buildDate })),
    ...projects.map((project) => ({
      url: `${origin}/projects/${project.slug}`,
      lastModified: project.finishedOn ?? project.startedOn,
    })),
  ];
}
