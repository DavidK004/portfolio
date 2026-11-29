import type { Profile } from "@/lib/content/shared";
import { CollapseButton } from "./collapse-button";
import { NavList } from "./nav-list";
import { ProfileHeader } from "./profile-header";

/** The desktop sidebar card (≥ 1024 px). Below that, the top bar and drawer take over. */
export function Sidebar({ profile, projectSlugs }: { profile: Profile; projectSlugs: readonly string[] }) {
  return (
    <header
      id="site-sidebar"
      className="hidden rounded-2xl border border-line bg-surface px-4 py-6 lg:sticky lg:top-6 lg:z-10 lg:mt-6 lg:ml-6 lg:block lg:w-70 lg:self-start lg:transition-[width] lg:duration-250 lg:ease-standard motion-reduce:lg:transition-none lg:sidebar-collapsed:w-18"
    >
      <div className="flex items-center gap-2 lg:sidebar-collapsed:flex-col lg:sidebar-collapsed:gap-4">
        <div className="min-w-0 flex-1 lg:sidebar-collapsed:flex-none">
          <ProfileHeader profile={profile} />
        </div>
        <CollapseButton />
      </div>
      <div className="mt-10">
        <NavList projectSlugs={projectSlugs} variant="sidebar" />
      </div>
    </header>
  );
}
