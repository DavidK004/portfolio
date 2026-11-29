import { HomeHero } from "@/components/home/home-hero";
import { getProfile } from "@/lib/content";

export default async function HomePage() {
  const profile = await getProfile();
  return (
    <div className="flex flex-col gap-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <HomeHero role={profile.role} tagline={profile.tagline} />
    </div>
  );
}
