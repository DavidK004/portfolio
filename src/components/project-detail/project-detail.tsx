import type { ReactNode } from "react";
import { ProjectFacts } from "@/components/project-detail/project-facts";
import { ProjectGallery } from "@/components/project-detail/project-gallery";
import { ProjectHeader } from "@/components/project-detail/project-header";
import type { ProjectGridItem } from "@/components/project/project-grid-card";
import { ProjectGridSection } from "@/components/project/project-grid-section";
import { uiStrings, type Project, type Skill } from "@/lib/content";

export const MORE_PROJECTS_LIMIT = 4;

/** The body of /projects/[slug]: header, gallery, about + side card, then the More Projects grid. */
export function ProjectDetail({
  project,
  tagSkills,
  body,
  moreProjects,
}: {
  project: Project;
  tagSkills: Skill[];
  body: ReactNode;
  moreProjects: ProjectGridItem[];
}) {
  return (
    <>
      <div className="mx-auto flex w-full max-w-225 flex-col gap-10">
        <ProjectHeader project={project} />
        <ProjectGallery images={project.gallery} />
        <div className="flex flex-col gap-10 xl:grid xl:grid-cols-[minmax(0,1fr)_19.375rem] xl:gap-12">
          <section aria-labelledby="about-project-heading" className="flex min-w-0 flex-col gap-4">
            <h2 id="about-project-heading" className="text-xl/7 font-bold text-fg">
              {uiStrings.projectDetail.aboutProject}
            </h2>
            <div data-prose className="flex flex-col gap-4 break-words">
              {body}
            </div>
          </section>
          <ProjectFacts project={project} tagSkills={tagSkills} />
        </div>
      </div>
      <ProjectGridSection
        headingId="more-projects-heading"
        heading={uiStrings.projectDetail.moreProjects}
        items={moreProjects}
      />
    </>
  );
}
