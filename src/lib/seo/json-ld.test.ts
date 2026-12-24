import { expect, test } from "vitest";

import type { Profile, Project } from "@/lib/content/shared";

import { creativeWorkJsonLd, personJsonLd, serializeJsonLd } from "./json-ld";

const origin = "https://x.test";

const profile = {
  name: "Ada Lovelace",
  role: "Engineer",
  avatar: { src: "/images/profile/avatar.jpg", alt: "Ada" },
  email: "ada@x.test",
  socials: { github: "https://github.com/ada", linkedin: "http://insecure.test/ada", telegram: "https://t.me/ada" },
} as Profile;

const project = {
  slug: "engine",
  title: "Engine",
  summary: "An analytical engine.",
  startedOn: "2026-01-01",
  links: {},
} as Project;

test("SEO-05: the Person has name, role, url, image, https sameAs and email", () => {
  expect(personJsonLd(profile, origin)).toEqual({
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Ada Lovelace",
    jobTitle: "Engineer",
    url: origin,
    image: "https://x.test/images/profile/avatar.jpg",
    sameAs: ["https://github.com/ada", "https://t.me/ada"],
    email: "ada@x.test",
  });
});

test("SEO-05: the CreativeWork has no codeRepository key without a repo link", () => {
  const data = creativeWorkJsonLd(project, profile, origin);
  expect(data).toMatchObject({
    "@type": "CreativeWork",
    name: "Engine",
    description: "An analytical engine.",
    dateCreated: "2026-01-01",
    author: { "@type": "Person", name: "Ada Lovelace", url: origin },
    url: "https://x.test/projects/engine",
  });
  expect("codeRepository" in data).toBe(false);
  const withRepo = creativeWorkJsonLd(
    { ...project, links: { repo: "https://github.com/ada/engine" } },
    profile,
    origin,
  );
  expect(withRepo.codeRepository).toBe("https://github.com/ada/engine");
});

test("SEO-05: serialised JSON-LD escapes < and round-trips", () => {
  const output = serializeJsonLd({ name: "</script><b>" });
  expect(output).not.toContain("<");
  expect(output).toContain("\\u003c");
  expect(JSON.parse(output)).toEqual({ name: "</script><b>" });
});
