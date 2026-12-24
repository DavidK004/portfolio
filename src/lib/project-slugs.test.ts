import path from "node:path";
import { expect, test } from "vitest";
import { getProjects } from "@/lib/content";
import { readProjectSlugs } from "./project-slugs";

test("DETAIL-01: the proxy allowlist equals the data layer's project slugs", async () => {
  const proxySlugs = readProjectSlugs(path.join(process.cwd(), "content/projects"));
  const dataLayerSlugs = (await getProjects()).map(({ slug }) => slug).sort();
  expect(proxySlugs.length).toBeGreaterThan(0);
  expect(proxySlugs).toEqual(dataLayerSlugs);
});
