import { SectionHeading } from "@/components/section-heading";
import { FeaturedProjectCard } from "@/components/project/featured-project-card";
import { uiStrings, type Project, type Skill } from "@/lib/content";

export const LATEST_PROJECT_TAG_LIMIT = 3;

export function LatestProject({ project, tagSkills }: { project: Project | null; tagSkills: Skill[] }) {
  if (project === null) return null;
  return (
    <section aria-labelledby="latest-project-heading" className="mx-auto flex w-full max-w-175 flex-col gap-6">
      <SectionHeading id="latest-project-heading">{uiStrings.home.latestProject}</SectionHeading>
      <FeaturedProjectCard project={project} tagSkills={tagSkills} headingLevel="h3" />
    </section>
  );
}
