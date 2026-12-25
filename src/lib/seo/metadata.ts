import type { Metadata } from "next";

import type { Profile } from "@/lib/content/shared";
import { rootTitle } from "@/lib/shell/titles";

type ProfileIdentity = Pick<Profile, "name" | "role">;

export type PageMetadataInput = {
  path: string;
  title?: string;
  description: string;
  type?: "website" | "article";
};

/** The full document title the root layout's template produces; used for `og:title`. */
export function fullTitle(title: string | undefined, profile: ProfileIdentity): string {
  const { default: defaultTitle, template } = rootTitle(profile);
  return title === undefined ? defaultTitle : template.replace("%s", title);
}

/** Per-page description, canonical, Open Graph and Twitter metadata (SEO-01). `metadataBase` resolves the paths. */
export function pageMetadata(input: PageMetadataInput, profile: ProfileIdentity): Metadata {
  const { path, title, description, type = "website" } = input;
  return {
    ...(title === undefined ? {} : { title }),
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle(title, profile), description, url: path, type },
    twitter: { card: "summary_large_image" },
  };
}
