import { render, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { pickOtherProjects, pickSkillsByIds } from "../../lib/content/select";
import type { Project } from "@/lib/content/shared";
import { makeProject, makeSkill } from "../../../tests/fixtures/content";
import { GALLERY_SIZES } from "./project-gallery";
import { MORE_PROJECTS_LIMIT, ProjectDetail } from "./project-detail";

const skills = [makeSkill({ id: "react" }), makeSkill({ id: "typescript" }), makeSkill({ id: "git" })];

function renderDetail(
  overrides: Partial<Project> = {},
  moreProjects: Parameters<typeof ProjectDetail>[0]["moreProjects"] = [],
) {
  const project = makeProject({ slug: "current", ...overrides });
  return render(
    <ProjectDetail
      project={project}
      tagSkills={pickSkillsByIds(skills, project.tags)}
      body={<p>Body text</p>}
      moreProjects={moreProjects}
    />,
  );
}

test("DETAIL-03: View Project → links.live and View Code → links.repo, both external", () => {
  const view = renderDetail();
  const live = view.getByRole("link", { name: /^View Project\s?\(opens in new tab\)$/ });
  const repo = view.getByRole("link", { name: /^View Code\s?\(opens in new tab\)$/ });
  expect(live.getAttribute("href")).toBe("https://example.com");
  expect(repo.getAttribute("href")).toBe("https://github.com/example/repo");
  expect(live.getAttribute("target")).toBe("_blank");
  expect(repo.getAttribute("target")).toBe("_blank");
});

test("DETAIL-03: without links.live, View Project isn't rendered", () => {
  const view = renderDetail({ links: { repo: "https://github.com/example/repo" } });
  expect(view.queryByRole("link", { name: /View Project/ })).toBeNull();
  expect(view.getByRole("link", { name: /View Code/ })).toBeDefined();
});

test("DETAIL-03: with no links, the header has no actions", () => {
  const view = renderDetail({ links: {} });
  expect(view.queryByRole("link", { name: /^View / })).toBeNull();
  const header = view.getByRole("heading", { level: 1 }).parentElement?.parentElement;
  expect(header?.children).toHaveLength(1);
});

test("DETAIL-04: one image per gallery entry, first two eager, first high priority", () => {
  const view = renderDetail({
    gallery: [
      { src: "/images/test/one.jpg", alt: "Shot one" },
      { src: "/images/test/two.jpg", alt: "Shot two" },
      { src: "/images/test/three.jpg", alt: "Shot three" },
    ],
  });
  const images = within(view.getByRole("list", { name: "Gallery" })).getAllByRole("img");
  expect(images.map((image) => image.getAttribute("alt"))).toEqual(["Shot one", "Shot two", "Shot three"]);
  expect(images[0].getAttribute("loading")).not.toBe("lazy");
  expect(images[1].getAttribute("loading")).not.toBe("lazy");
  expect(images[2].getAttribute("loading")).toBe("lazy");
  expect(images[0].getAttribute("fetchpriority")).toBe("high");
  expect(images[1].getAttribute("fetchpriority")).not.toBe("high");
  for (const image of images) expect(image.getAttribute("sizes")).toBe(GALLERY_SIZES);
});

test("DETAIL-04: an empty gallery renders no gallery element", () => {
  const view = renderDetail({ gallery: [] });
  expect(view.queryByRole("list", { name: "Gallery" })).toBeNull();
});

test("DETAIL-06: the aside lists skills, contributors and dates", () => {
  const view = renderDetail({
    tags: ["typescript", "react"],
    contributors: [{ name: "Ada", url: "https://ada.example" }, { name: "Linus" }],
    startedOn: "2026-02-15",
    finishedOn: "2026-03-01",
  });
  const aside = within(view.getByRole("complementary", { name: "Project details" }));
  const headings = aside.getAllByRole("heading", { level: 3 });
  expect(headings.map((heading) => heading.textContent)).toEqual(["Skills", "Contributors", "Information"]);

  const skillsList = headings[0].nextElementSibling as HTMLElement;
  expect(skillsList.tagName).toBe("UL");
  expect(
    within(skillsList)
      .getAllByRole("listitem")
      .map((chip) => chip.textContent),
  ).toEqual(["Skill typescript", "Skill react"]);

  expect(aside.getByRole("link", { name: /^Ada/ }).getAttribute("href")).toBe("https://ada.example");
  expect(aside.getByText("Linus").closest("a")).toBeNull();
  expect(aside.getAllByRole("link")).toHaveLength(1);
  expect(aside.getByText("Started 15 February 2026")).toBeDefined();
  expect(aside.getByText("Finished 1 March 2026")).toBeDefined();
});

test("DETAIL-06: without finishedOn it says In progress", () => {
  const view = renderDetail({ finishedOn: undefined });
  expect(view.getByText("In progress")).toBeDefined();
  expect(view.queryByText(/^Finished/)).toBeNull();
});

test("DETAIL-05: About the project is an h2 followed by the body", () => {
  const view = renderDetail();
  expect(view.getByRole("heading", { level: 2, name: "About the project" })).toBeDefined();
  const region = view.getByRole("region", { name: "About the project" });
  const prose = within(region).getByText("Body text").closest("[data-prose]");
  expect(prose).not.toBeNull();
  expect(region.contains(prose)).toBe(true);
});

test("DETAIL-08: More Projects shows the 3 other projects newest first", () => {
  const projects = [
    makeProject({ slug: "a", startedOn: "2024-01-01" }),
    makeProject({ slug: "b", startedOn: "2025-06-01" }),
    makeProject({ slug: "c", startedOn: "2024-06-01" }),
    makeProject({ slug: "d", startedOn: "2025-01-01" }),
  ];
  const moreProjects = pickOtherProjects(projects, "a", MORE_PROJECTS_LIMIT).map((project) => ({
    project,
    tag: pickSkillsByIds(skills, [project.tags[0]])[0],
  }));
  const view = render(
    <ProjectDetail project={projects[0]} tagSkills={[]} body={<p>Body text</p>} moreProjects={moreProjects} />,
  );
  const items = within(view.getByRole("region", { name: "More Projects" })).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(items.map((item) => within(item).getByRole("link").textContent)).toEqual([
    "Project b",
    "Project d",
    "Project c",
  ]);
});

test("DETAIL-08: no other projects, no More Projects heading", () => {
  const view = renderDetail({}, []);
  expect(view.queryByRole("heading", { name: "More Projects" })).toBeNull();
});
