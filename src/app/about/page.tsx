import type { Metadata } from "next";
import { AboutOverview } from "@/components/about/about-overview";
import {
  getEducation,
  getExperience,
  getProfile,
  getSkillCategories,
  getSkills,
  getSkillsByIds,
  uiStrings,
} from "@/lib/content";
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
    <AboutOverview
      profile={profile}
      skillGroups={categories.map((category, index) => ({ category, skills: categorySkills[index] }))}
      experience={experience.map((entry, index) => ({ entry, techSkills: techSkills[index] }))}
      education={education}
    />
  );
}
