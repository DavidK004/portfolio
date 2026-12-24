import { getProfile } from "@/lib/content";
import { OG_IMAGE_SIZE, renderOgImage } from "@/lib/og/og-image";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = "David Katrinka, Junior Frontend Developer";

export default async function Image() {
  const profile = await getProfile();
  return renderOgImage({
    title: profile.name,
    subtitle: profile.tagline,
    byline: `${profile.name} · ${profile.role}`,
  });
}
