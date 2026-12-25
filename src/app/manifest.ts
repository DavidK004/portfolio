import type { MetadataRoute } from "next";
import { getProfile } from "@/lib/content";
import { MONOGRAM } from "@/lib/seo/monogram";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const profile = await getProfile();
  return {
    name: `${profile.name} · ${profile.role}`,
    short_name: profile.name,
    start_url: "/",
    display: "browser",
    theme_color: MONOGRAM.background,
    background_color: MONOGRAM.background,
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon", type: "image/png", sizes: "180x180" },
    ],
  };
}
