import { getProfile, uiStrings } from "@/lib/content";
import { OG_IMAGE_SIZE, renderOgImage } from "@/lib/og/og-image";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = "Projects by David Katrinka";

export default async function Image() {
  const profile = await getProfile();
  return renderOgImage({
    title: uiStrings.projects.title,
    subtitle: uiStrings.seo.projectsDescription,
    byline: `${profile.name} · ${profile.role}`,
  });
}
