import type { Profile, Project } from "@/lib/content/shared";
import { isHttpsUrl } from "@/lib/urls";

/** schema.org Person for the home and about pages (SEO-05). Non-https socials are dropped. */
export function personJsonLd(profile: Profile, origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.role,
    url: origin,
    image: origin + profile.avatar.src,
    sameAs: Object.values(profile.socials).filter(isHttpsUrl),
    email: profile.email,
  };
}

/** schema.org CreativeWork for a project page (SEO-05). `codeRepository` only when there is a repo link. */
export function creativeWorkJsonLd(project: Project, profile: Profile, origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    dateCreated: project.startedOn,
    author: { "@type": "Person", name: profile.name, url: origin },
    url: `${origin}/projects/${project.slug}`,
    ...(project.links.repo === undefined ? {} : { codeRepository: project.links.repo }),
  };
}

/** JSON for an inline `<script>`: `<` is escaped so text can never close the tag. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
