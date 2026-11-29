import { ProjectGridCard, type ProjectGridItem } from "@/components/project/project-grid-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";

/** A centered heading over a two-column grid of project cards; renders nothing when there are no items. */
export function ProjectGridSection({
  headingId,
  heading,
  items,
}: {
  headingId: string;
  heading: string;
  items: ProjectGridItem[];
}) {
  if (items.length === 0) return null;
  return (
    <Reveal>
      <section aria-labelledby={headingId} className="flex flex-col gap-6">
        <SectionHeading id={headingId}>{heading}</SectionHeading>
        <ul className="mx-auto grid w-full max-w-[49.75rem] grid-cols-1 gap-y-6 md:grid-cols-2 md:gap-x-25">
          {items.map((item) => (
            <li key={item.project.slug}>
              <ProjectGridCard {...item} />
            </li>
          ))}
        </ul>
      </section>
    </Reveal>
  );
}
