import { render, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { pickFeaturedProject, pickNonFeaturedProjects, pickSkillsByIds } from "../../lib/content/select";
import type { Project } from "@/lib/content/shared";
import { makeProject, makeSkill } from "../../../tests/fixtures/content";
import { ProjectsOverview } from "./projects-overview";

const skills = [makeSkill({ id: "react" }), makeSkill({ id: "typescript" }), makeSkill({ id: "git" })];

// Deliberately unsorted; the featured one is neither the newest nor the oldest.
const fourProjects = [
  makeProject({ slug: "oldest", startedOn: "2024-01-01", tags: ["git"] }),
  makeProject({ slug: "featured", startedOn: "2024-06-01", featured: true }),
  makeProject({ slug: "newest", startedOn: "2025-06-01", tags: ["typescript"] }),
  makeProject({ slug: "middle", startedOn: "2025-01-01" }),
];

// The same composition as src/app/projects/page.tsx.
function propsFor(projects: Project[]) {
  return {
    featured: pickFeaturedProject(projects),
    gridItems: pickNonFeaturedProjects(projects).map((project) => ({
      project,
      tag: pickSkillsByIds(skills, [project.tags[0]])[0],
    })),
  };
}

function renderOverview(projects: Project[]) {
  return render(<ProjectsOverview {...propsFor(projects)} />);
}

function gridItems(view: ReturnType<typeof renderOverview>) {
  return within(view.getByRole("region", { name: "All Projects" })).getAllByRole("listitem");
}

test("PROJ-04: All Projects shows the 3 non-featured projects newest first, each card one link", () => {
  const view = renderOverview(fourProjects);
  expect(view.getByRole("heading", { level: 2, name: "All Projects" })).toBeDefined();
  const items = gridItems(view);
  expect(items).toHaveLength(3);

  const links = items.map((item) => within(item).getByRole("link"));
  expect(links.map((link) => link.textContent)).toEqual(["Project newest", "Project middle", "Project oldest"]);
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/projects/newest",
    "/projects/middle",
    "/projects/oldest",
  ]);
  for (const link of links) expect(link.getAttribute("href")).not.toBe("/projects/featured");

  const tagNames = ["Skill typescript", "Skill react", "Skill git"];
  for (const [index, item] of items.entries()) {
    expect(item.querySelectorAll("a, button, [tabindex]")).toHaveLength(1);
    expect(within(item).getByRole("link", { name: links[index].textContent ?? "" })).toBe(links[index]);
    const chip = within(item).getByText(tagNames[index]);
    expect(links[index].contains(chip)).toBe(false);
  }
});

test("PROJ-04: the featured card has an h2 title, no chips, and View Project", () => {
  const view = renderOverview(fourProjects);
  const featuredCard = view.getAllByRole("article")[0];
  expect(within(featuredCard).getByRole("heading", { level: 2 }).textContent).toBe("Project featured");
  expect(within(featuredCard).queryAllByRole("listitem")).toHaveLength(0);
  expect(within(featuredCard).getByRole("link", { name: "View Project" }).getAttribute("href")).toBe(
    "/projects/featured",
  );
});

test("PROJ-07: grid covers lazy-load with grid sizes", () => {
  const view = renderOverview(fourProjects);
  const gridImages = within(view.getByRole("region", { name: "All Projects" })).getAllByRole("img");
  expect(gridImages).toHaveLength(3);
  for (const image of gridImages) {
    expect(image.getAttribute("loading")).toBe("lazy");
    // Hand-derived from the layout: cards hit 348 px at 844 (24 px page padding, 100 px gap, 796 px grid); two columns
    // of 50vw − 74px from 768; one column inside 24 px (sm) or 16 px padding below.
    expect(image.getAttribute("sizes")).toBe(
      "(min-width: 844px) 348px, (min-width: 768px) calc(50vw - 74px), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)",
    );
  }
  const featuredImage = within(view.getAllByRole("article")[0]).getByRole("img");
  expect(featuredImage.getAttribute("loading")).not.toBe("lazy");
});

test("PROJ-05: with no projects, only the empty state renders", () => {
  const view = renderOverview([]);
  expect(view.getByText("Projects are on their way. Check back soon.")).toBeDefined();
  expect(view.queryAllByRole("article")).toHaveLength(0);
  expect(view.queryAllByRole("list")).toHaveLength(0);
  expect(view.queryByRole("heading", { name: "All Projects" })).toBeNull();
});

test("PROJ-04: with no featured flag, the newest project is featured and not repeated in the grid", () => {
  const view = renderOverview(fourProjects.map((project) => ({ ...project, featured: undefined })));
  expect(within(view.getAllByRole("article")[0]).getByRole("heading", { level: 2 }).textContent).toBe("Project newest");
  expect(gridItems(view).map((item) => within(item).getByRole("link").getAttribute("href"))).toEqual([
    "/projects/middle",
    "/projects/featured",
    "/projects/oldest",
  ]);
});

test("PROJ-04: two projects give a one-card grid", () => {
  const view = renderOverview(fourProjects.filter(({ slug }) => slug === "featured" || slug === "oldest"));
  const items = gridItems(view);
  expect(items).toHaveLength(1);
  expect(within(items[0]).getAllByRole("link")).toHaveLength(1);
});
