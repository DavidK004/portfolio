import type { Metadata } from "next";
import { AboutOverview } from "@/components/about/about-overview";
import { JsonLd } from "@/components/json-ld";
import { siteUrl } from "@/lib/indexing";
import {
  getEducation,
  getExperience,
  getProfile,
  getSkillCategories,
  getSkills,
  getSkillsByIds,
  uiStrings,
} from "@/lib/content";
import { personJsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return pageMetadata(
    { path: "/about", title: uiStrings.about.title, description: uiStrings.seo.aboutDescription },
    profile,
  );
}

export default async function AboutPage() {
  const [profile, categories, experience, education] = await Promise.all([
    getProfile(),
    getSkillCategories(),
    getExperience(),
    getEducation(),
  ]);
  const [categorySkills, techSkills] = await Promise.all([
    Promise.all(categories.map((category) => getSkills(category.id))),
    Promise.all(experience.map((entry) => getSkillsByIds(entry.tech))),
  ]);
  return (
    <>
      <JsonLd data={personJsonLd(profile, siteUrl({ SITE_URL: process.env.SITE_URL }))} />
      <AboutOverview
        profile={profile}
        skillGroups={categories.map((category, index) => ({ category, skills: categorySkills[index] }))}
        experience={experience.map((entry, index) => ({ entry, techSkills: techSkills[index] }))}
        education={education}
      />
    </>
  );
}
