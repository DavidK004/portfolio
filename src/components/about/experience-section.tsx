import Image from "next/image";
import { Chip } from "@/components/chip";
import { ExperienceEntry } from "@/components/about/experience-entry";
import { EXPERIENCE_ROW_CLASS_NAME } from "@/components/about/experience-row";
import { SectionHeading } from "@/components/section-heading";
import { formatMonthRange, uiStrings, type Experience, type Skill } from "@/lib/content";

export type ExperienceItem = { entry: Experience; techSkills: Skill[] };

/**
 * About → My Experience (D-25): a disclosure list that looks like the design's table from 768 px. The header row is
 * visual only; each button's text already carries employer, position and duration (ABOUT-08, ABOUT-10).
 */
export function ExperienceSection({ items }: { items: ExperienceItem[] }) {
  const { about } = uiStrings;
  return (
    <section aria-labelledby="experience-heading" className="flex w-full flex-col gap-6">
      <SectionHeading id="experience-heading">{about.experience}</SectionHeading>
      <div className="overflow-hidden rounded-2xl bg-surface">
        <div
          aria-hidden="true"
          data-experience-header
          className={`${EXPERIENCE_ROW_CLASS_NAME} hidden border-b border-muted py-5 text-xl/7 font-bold text-fg md:grid`}
        >
          <span className="md:col-start-2">{about.employer}</span>
          <span className="md:col-start-3">{about.duration}</span>
          <span className="md:col-start-4">{about.position}</span>
        </div>
        <ul className="divide-y divide-muted">
          {items.map(({ entry, techSkills }) => (
            <ExperienceEntry
              key={entry.id}
              detailsId={`experience-${entry.id}-details`}
              summary={
                <>
                  {entry.logo ? (
                    <Image
                      src={entry.logo.src}
                      alt=""
                      width={32}
                      height={32}
                      className="col-start-1 row-start-1 size-8 rounded-md object-contain md:justify-self-center"
                    />
                  ) : null}
                  <span data-field="employer" className="col-start-2 row-start-1 text-fg md:text-muted">
                    {entry.employer}
                  </span>
                  <span data-field="position" className="col-start-2 row-start-2 md:col-start-4 md:row-start-1">
                    {entry.position}
                  </span>
                  <span data-field="duration" className="col-start-2 row-start-3 md:col-start-3 md:row-start-1">
                    {formatMonthRange(entry.start, entry.end)}
                  </span>
                </>
              }
            >
              <ul className="flex list-disc flex-col gap-2 pl-6 text-[1rem]/6 text-muted marker:text-muted">
                {entry.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              <ul aria-label={about.techStack} className="flex flex-wrap gap-2">
                {techSkills.map((skill) => (
                  <Chip key={skill.id} icon={skill.icon}>
                    {skill.name}
                  </Chip>
                ))}
              </ul>
            </ExperienceEntry>
          ))}
        </ul>
      </div>
    </section>
  );
}
