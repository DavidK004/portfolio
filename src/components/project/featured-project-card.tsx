import Image from "next/image";
import { faArrowUpRightFromSquare } from "@fortawesome/free-solid-svg-icons";
import { ButtonLink } from "@/components/button-link";
import { Chip } from "@/components/chip";
import { uiStrings, type Project, type Skill } from "@/lib/content";

export function FeaturedProjectCard({
  project,
  tagSkills,
  headingLevel: Heading,
}: {
  project: Project;
  tagSkills: Skill[];
  headingLevel: "h2" | "h3";
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="relative aspect-video w-full">
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          fill
          sizes="(min-width: 748px) 700px, calc(100vw - 2rem)"
          loading="eager"
          fetchPriority="high"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col gap-4 p-4">
        <Heading className="text-[1rem]/6 font-semibold text-fg">{project.title}</Heading>
        {tagSkills.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {tagSkills.map((skill) => (
              <Chip key={skill.id} icon={skill.icon}>
                {skill.name}
              </Chip>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <p className="text-[1rem]/6 font-semibold text-muted">{project.summary}</p>
          {/* prefetch off: /projects/[slug] doesn't exist yet (D-41); project-detail.md turns it on. */}
          <ButtonLink
            href={`/projects/${project.slug}`}
            variant="primary"
            prefetch={false}
            icon={faArrowUpRightFromSquare}
            className="w-full shrink-0 sm:w-auto"
          >
            {uiStrings.projects.viewProject}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
