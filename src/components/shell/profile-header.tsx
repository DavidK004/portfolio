import Image from "next/image";
import type { Profile } from "@/lib/content/shared";
import { StatusLine } from "./status-line";

/** Avatar, name and status. The avatar is decorative here because the name sits next to it. */
export function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <div className="relative flex min-w-0 items-center gap-3 lg:sidebar-collapsed:gap-0">
      <Image
        src={profile.avatar.src}
        alt=""
        width={40}
        height={40}
        className="size-10 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-fg lg:sidebar-collapsed:sr-only">{profile.name}</p>
        <StatusLine status={profile.status} />
      </div>
    </div>
  );
}
