import { FeaturedProjectCard } from "@/components/project/featured-project-card";
import type { ProjectGridItem } from "@/components/project/project-grid-card";
import { ProjectGridSection } from "@/components/project/project-grid-section";
import { uiStrings, type Project } from "@/lib/content";

/**
 * The body of /projects: the featured card (no chips, as designed) and, when other projects exist, the "All Projects"
 * grid. No projects at all → the empty-state text only. `featured` is null only when there are no projects.
 */
export function ProjectsOverview({ featured, gridItems }: { featured: Project | null; gridItems: ProjectGridItem[] }) {
  if (featured === null) {
    return <p className="text-center text-[1rem]/6 text-muted">{uiStrings.projects.empty}</p>;
  }
  return (
    <div className="flex flex-col gap-20">
      <div className="mx-auto w-full max-w-175">
        <FeaturedProjectCard project={featured} tagSkills={[]} headingLevel="h2" />
      </div>
      <ProjectGridSection headingId="all-projects-heading" heading={uiStrings.projects.allProjects} items={gridItems} />
    </div>
  );
}
