import { SkillTabs } from "@/components/about/skill-tabs";
import { SectionHeading } from "@/components/section-heading";
import { SKILL_GRID_CLASS_NAME, SkillCard } from "@/components/skill-card";
import { uiStrings, type Skill, type SkillCategory } from "@/lib/content";

export type SkillGroup = { category: SkillCategory; skills: Skill[] };

/** About → My Skills: one tab per non-empty category (ABOUT-05). Cards render on the server and are passed in. */
export function SkillsSection({ groups }: { groups: SkillGroup[] }) {
  const tabs = groups.map(({ category, skills }) => ({
    id: category.id,
    label: category.label,
    panel: (
      <ul className={SKILL_GRID_CLASS_NAME}>
        {skills.map((skill) => (
          <li key={skill.id}>
            <SkillCard skill={skill} categoryLabel={category.label} headingLevel="h4" />
          </li>
        ))}
      </ul>
    ),
  }));
  return (
    <section aria-labelledby="skills-heading" className="flex w-full flex-col gap-6">
      <SectionHeading id="skills-heading">{uiStrings.about.skills}</SectionHeading>
      <SkillTabs tabs={tabs} />
    </section>
  );
}
