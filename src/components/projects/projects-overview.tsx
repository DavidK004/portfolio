import { FeaturedProjectCard } from "@/components/project/featured-project-card";
import { ProjectGridCard, type ProjectGridItem } from "@/components/project/project-grid-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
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
      {gridItems.length > 0 ? (
        <Reveal>
          <section aria-labelledby="all-projects-heading" className="flex flex-col gap-6">
            <SectionHeading id="all-projects-heading">{uiStrings.projects.allProjects}</SectionHeading>
            <ul className="mx-auto grid w-full max-w-[49.75rem] grid-cols-1 gap-y-6 md:grid-cols-2 md:gap-x-25">
              {gridItems.map((item) => (
                <li key={item.project.slug}>
                  <ProjectGridCard {...item} />
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      ) : null}
    </div>
  );
}
