import { HomeHero } from "@/components/home/home-hero";
import { LATEST_PROJECT_TAG_LIMIT, LatestProject } from "@/components/home/latest-project";
import { Reveal } from "@/components/reveal";
import { getFeaturedProject, getProfile, getSkillsByIds } from "@/lib/content";

export default async function HomePage() {
  const profile = await getProfile();
  const project = await getFeaturedProject();
  const tagSkills = project ? await getSkillsByIds(project.tags.slice(0, LATEST_PROJECT_TAG_LIMIT)) : [];
  return (
    <div className="flex flex-col gap-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <HomeHero role={profile.role} tagline={profile.tagline} />
      {project ? (
        <Reveal>
          <LatestProject project={project} tagSkills={tagSkills} />
        </Reveal>
      ) : null}
    </div>
  );
}
