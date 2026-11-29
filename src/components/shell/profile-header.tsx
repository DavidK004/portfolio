import Image from "next/image";
import type { Profile } from "@/lib/content/shared";
import { StatusLine } from "./status-line";

/** Avatar, name and status. The avatar is decorative here because the name sits next to it. */
export function ProfileHeader({ profile }: { profile: Profile }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Image
        src={profile.avatar.src}
        alt=""
        width={40}
        height={40}
        sizes="40px"
        className="size-10 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-fg">{profile.name}</p>
        <StatusLine status={profile.status} />
      </div>
    </div>
  );
}
