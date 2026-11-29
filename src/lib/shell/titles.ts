import type { Profile } from "@/lib/content/shared";

export function rootTitle(profile: Pick<Profile, "name" | "role">): {
  default: string;
  template: string;
} {
  return {
    default: `${profile.name} · ${profile.role}`,
    template: `%s · ${profile.name}`,
  };
}
