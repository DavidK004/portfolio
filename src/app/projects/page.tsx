import type { Metadata } from "next";
import { PageContent } from "@/components/page-content";
import { PageHeader } from "@/components/page-header";
import { ProjectsOverview } from "@/components/projects/projects-overview";
import { getFeaturedProject, getNonFeaturedProjects, getProfile, getSkillsByIds, uiStrings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return pageMetadata(
    { path: "/projects", title: uiStrings.projects.title, description: uiStrings.seo.projectsDescription },
    profile,
  );
}

export default async function ProjectsPage() {
  const [featured, nonFeatured] = await Promise.all([getFeaturedProject(), getNonFeaturedProjects()]);
  // Grid cards show only the first tag (projects.md); one lookup, in the same order as the projects.
  const tags = await getSkillsByIds(nonFeatured.map((project) => project.tags[0]));
  const gridItems = nonFeatured.map((project, index) => ({ project, tag: tags[index] }));
  return (
    <PageContent>
      <div className="flex flex-col gap-10">
        <PageHeader title={uiStrings.projects.title} subtitle={uiStrings.projects.subtitle} />
        <ProjectsOverview featured={featured} gridItems={gridItems} />
      </div>
    </PageContent>
  );
}
