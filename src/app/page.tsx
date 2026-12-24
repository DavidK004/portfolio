import type { Metadata } from "next";
import { FeaturedSkills } from "@/components/home/featured-skills";
import { HomeHero } from "@/components/home/home-hero";
import { LATEST_PROJECT_TAG_LIMIT, LatestProject } from "@/components/home/latest-project";
import { JsonLd } from "@/components/json-ld";
import { PageContent } from "@/components/page-content";
import { Reveal } from "@/components/reveal";
import { siteUrl } from "@/lib/indexing";
import { getFeaturedProject, getFeaturedSkills, getProfile, getSkillCategories, getSkillsByIds } from "@/lib/content";
import { personJsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return pageMetadata({ path: "/", description: profile.tagline }, profile);
}

export default async function HomePage() {
  const [profile, project, featuredSkills, skillCategories] = await Promise.all([
    getProfile(),
    getFeaturedProject(),
    getFeaturedSkills(),
    getSkillCategories(),
  ]);
  const tagSkills = project ? await getSkillsByIds(project.tags.slice(0, LATEST_PROJECT_TAG_LIMIT)) : [];
  return (
    <PageContent>
      <JsonLd data={personJsonLd(profile, siteUrl({ SITE_URL: process.env.SITE_URL }))} />
      <HomeHero role={profile.role} tagline={profile.tagline} />
      {project ? (
        <Reveal>
          <LatestProject project={project} tagSkills={tagSkills} />
        </Reveal>
      ) : null}
      <Reveal>
        <FeaturedSkills skills={featuredSkills} categories={skillCategories} />
      </Reveal>
    </PageContent>
  );
}
