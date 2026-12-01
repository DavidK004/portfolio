import { AboutIntro } from "@/components/about/about-intro";
import { EducationSection } from "@/components/about/education-section";
import { ExperienceSection, type ExperienceItem } from "@/components/about/experience-section";
import { SkillsSection, type SkillGroup } from "@/components/about/skills-section";
import { PageContent } from "@/components/page-content";
import { Reveal } from "@/components/reveal";
import type { Education, Profile } from "@/lib/content";

/** The About page body. An empty list omits its whole section, heading included (about.md → Empty states). */
export function AboutOverview({
  profile,
  skillGroups,
  experience,
  education,
}: {
  profile: Profile;
  skillGroups: SkillGroup[];
  experience: ExperienceItem[];
  education: Education[];
}) {
  return (
    <PageContent>
      <div className="mx-auto flex w-full max-w-225 flex-col gap-20">
        <AboutIntro profile={profile} />
        {skillGroups.length > 0 ? (
          <Reveal>
            <SkillsSection groups={skillGroups} />
          </Reveal>
        ) : null}
        {experience.length > 0 ? (
          <Reveal>
            <ExperienceSection items={experience} />
          </Reveal>
        ) : null}
        {education.length > 0 ? (
          <Reveal>
            <EducationSection entries={education} />
          </Reveal>
        ) : null}
      </div>
    </PageContent>
  );
}
