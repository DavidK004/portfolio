import { CHIP_CLASS_NAME } from "@/components/chip";
import { SkillIcon } from "@/components/skill-icon";
import type { Skill } from "@/lib/content";

/** The skill card grid (Home → Featured Skills, About → My Skills): 250 px cards, 1 / 2 (≥ 640) / 3 (≥ 1280) columns. */
export const SKILL_GRID_CLASS_NAME =
  "mx-auto grid w-full max-w-[52.875rem] grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2 xl:grid-cols-3";

/** Skill card (design-system → Skill card): icon tile, category badge, name, description. Non-interactive. */
export function SkillCard({
  skill,
  categoryLabel,
  headingLevel: Heading,
}: {
  skill: Skill;
  categoryLabel: string;
  headingLevel: "h3" | "h4";
}) {
  return (
    <div className="flex h-full flex-col gap-4 rounded-[1.25rem] bg-surface p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-line text-fg">
          <SkillIcon icon={skill.icon} className="size-8" />
        </div>
        <span className={CHIP_CLASS_NAME}>{categoryLabel}</span>
      </div>
      <div className="flex flex-col gap-1">
        <Heading className="text-[1rem]/6 font-semibold text-fg">{skill.name}</Heading>
        <p className="text-[0.875rem]/5 text-muted">{skill.description}</p>
      </div>
    </div>
  );
}
