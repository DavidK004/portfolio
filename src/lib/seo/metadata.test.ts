import { expect, test } from "vitest";

import { pageMetadata } from "./metadata";

const profile = { name: "David Katrinka", role: "Junior Frontend Developer" };
const description = "A page description that is long enough to be realistic.";

test("SEO-01: a titled page gets canonical, Open Graph and Twitter metadata", () => {
  expect(pageMetadata({ path: "/about", title: "About me", description }, profile)).toEqual({
    title: "About me",
    description,
    alternates: { canonical: "/about" },
    openGraph: { title: "About me · David Katrinka", description, url: "/about", type: "website" },
    twitter: { card: "summary_large_image" },
  });
});

test("SEO-01: without a title the root default is used and no title key is set", () => {
  const metadata = pageMetadata({ path: "/", description }, profile);
  expect(metadata).not.toHaveProperty("title");
  expect(metadata.openGraph?.title).toBe("David Katrinka · Junior Frontend Developer");
});

test("SEO-01: type article is passed to Open Graph", () => {
  const metadata = pageMetadata({ path: "/projects/demo", title: "Demo", description, type: "article" }, profile);
  expect(metadata.openGraph).toMatchObject({ type: "article" });
});
