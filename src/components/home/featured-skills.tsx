import { SkillCard } from "@/components/skill-card";
import { uiStrings, type Skill, type SkillCategory } from "@/lib/content";

export function FeaturedSkills({ skills, categories }: { skills: Skill[]; categories: SkillCategory[] }) {
  const labelsById = new Map(categories.map((category) => [category.id, category.label]));
  return (
    <section aria-labelledby="featured-skills-heading" className="flex w-full flex-col gap-6">
      <h2 id="featured-skills-heading" className="text-center text-[1.75rem]/9 font-bold text-fg sm:text-[2rem]/10">
        {uiStrings.home.featuredSkills}
      </h2>
      <ul className="mx-auto grid w-full max-w-[52.875rem] grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {skills.map((skill) => {
          // Content integrity guarantees every skill's category exists, so a miss is a bug.
          const categoryLabel = labelsById.get(skill.category);
          if (categoryLabel === undefined) throw new Error(`Unknown skill category: ${skill.category}`);
          return (
            <li key={skill.id}>
              <SkillCard skill={skill} categoryLabel={categoryLabel} headingLevel="h3" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
