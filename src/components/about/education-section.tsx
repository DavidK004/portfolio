import Image from "next/image";
import { SectionHeading } from "@/components/section-heading";
import { formatYearRange, uiStrings, type Education } from "@/lib/content";

/** About → My Education: one card per entry, logo above the text below 768 px and beside it from 768 px (ABOUT-11). */
export function EducationSection({ entries }: { entries: Education[] }) {
  const { about } = uiStrings;
  return (
    <section aria-labelledby="education-heading" className="flex w-full flex-col gap-6">
      <SectionHeading id="education-heading">{about.education}</SectionHeading>
      <ul className="flex flex-col gap-6">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex flex-col gap-6 rounded-2xl bg-surface p-6 md:flex-row md:items-center md:gap-12 md:p-12"
          >
            <Image
              src={entry.logo.src}
              alt={entry.logo.alt}
              width={220}
              height={123}
              className="h-[7.6875rem] w-55 shrink-0 self-center rounded-2xl object-contain"
            />
            <div className="flex min-w-0 flex-col gap-1 break-words">
              <h3 className="text-[1rem]/6 font-semibold text-fg">{entry.institution}</h3>
              <p className="text-[0.875rem]/5 font-semibold text-muted">{entry.field}</p>
              <p className="text-[0.875rem]/5 font-semibold text-muted">
                {`${about.duration}: ${formatYearRange(entry.startYear, entry.endYear)}`}
              </p>
              <p className="mt-2 text-[0.875rem]/5 text-muted">{entry.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
