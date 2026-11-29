import type { Profile } from "@/lib/content/shared";
import { NavList } from "./nav-list";
import { ProfileHeader } from "./profile-header";

/** The desktop sidebar card (≥ 1024 px). Below that, the top bar and drawer take over. */
export function Sidebar({ profile, projectSlugs }: { profile: Profile; projectSlugs: readonly string[] }) {
  return (
    <header
      id="site-sidebar"
      className="hidden rounded-2xl border border-line bg-surface px-4 py-6 lg:sticky lg:top-6 lg:mt-6 lg:ml-6 lg:block lg:w-70 lg:self-start"
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <ProfileHeader profile={profile} />
        </div>
        {/* Task 5: <CollapseButton /> */}
      </div>
      <div className="mt-10">
        <NavList projectSlugs={projectSlugs} variant="sidebar" />
      </div>
    </header>
  );
}
