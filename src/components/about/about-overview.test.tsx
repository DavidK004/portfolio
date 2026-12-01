import { fireEvent, render, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { formatMonthRange, formatYearRange, type Education } from "@/lib/content/shared";
import {
  makeEducation,
  makeExperience,
  makeProfile,
  makeSkill,
  makeSkillCategory,
} from "../../../tests/fixtures/content";
import { AboutOverview } from "./about-overview";
import type { ExperienceItem } from "./experience-section";

const react = makeSkill({ id: "react", category: "frontend" });
const typescript = makeSkill({ id: "typescript", category: "frontend" });
const git = makeSkill({ id: "git", category: "tools" });
const vitest = makeSkill({ id: "vitest", category: "tools" });

const skillGroups = [
  { category: makeSkillCategory("frontend"), skills: [react, typescript] },
  { category: makeSkillCategory("tools"), skills: [git, vitest] },
];

const withLogo = makeExperience({
  id: "with-logo",
  employer: "Logo Corp",
  position: "Engineer",
  start: "2025-09",
  end: null,
  logo: { src: "/images/test/logo.png" },
  tech: ["react", "typescript"],
});
const withoutLogo = makeExperience({
  id: "without-logo",
  employer: "Freelance",
  position: "Frontend Developer",
  start: "2024-11",
  end: "2025-03",
  tech: ["git"],
});

const experience: ExperienceItem[] = [
  { entry: withLogo, techSkills: [react, typescript] },
  { entry: withoutLogo, techSkills: [git] },
];

function renderAbout({
  items = experience,
  education = [makeEducation()],
}: { items?: ExperienceItem[]; education?: Education[] } = {}) {
  return render(
    <AboutOverview profile={makeProfile()} skillGroups={skillGroups} experience={items} education={education} />,
  );
}

function experienceButtons(view: ReturnType<typeof renderAbout>) {
  return within(view.getByRole("region", { name: "My Experience" })).getAllByRole("button");
}

test("ABOUT-08: an empty experience list omits the whole section", () => {
  const view = renderAbout({ items: [] });
  expect(view.queryByRole("heading", { name: "My Experience" })).toBeNull();
  expect(view.queryByText("Employer")).toBeNull();
});

test("ABOUT-11: an empty education list omits the whole section", () => {
  const view = renderAbout({ education: [] });
  expect(view.queryByRole("heading", { name: "My Education" })).toBeNull();
});

test("ABOUT-08: an entry without a logo has no image and a full accessible name", () => {
  const view = renderAbout();
  const [logoButton, plainButton] = experienceButtons(view);
  expect(within(plainButton).queryByRole("img")).toBeNull();
  expect(plainButton.querySelector("img")).toBeNull();
  const name = plainButton.textContent ?? "";
  for (const part of ["Freelance", "Frontend Developer", formatMonthRange("2024-11", "2025-03")]) {
    expect(name).toContain(part);
  }
  const logos = logoButton.querySelectorAll("img");
  expect(logos).toHaveLength(1);
  expect(logos[0]).toHaveAttribute("alt", "");
});

test("ABOUT-09: every toggle starts collapsed and controls an existing element", () => {
  const view = renderAbout();
  for (const button of experienceButtons(view)) {
    expect(button).toHaveAttribute("aria-expanded", "false");
    const controlsId = button.getAttribute("aria-controls");
    expect(controlsId).toMatch(/^experience-.+-details$/);
    expect(document.getElementById(controlsId ?? "")).not.toBeNull();
  }
  const [first, second] = experienceButtons(view);
  fireEvent.click(first);
  expect(first).toHaveAttribute("aria-expanded", "true");
  expect(second).toHaveAttribute("aria-expanded", "false");
});

test("ABOUT-09: the details list the highlights and the tech chips", () => {
  const view = renderAbout();
  const details = document.getElementById("experience-with-logo-details");
  if (!details) throw new Error("details not found");
  expect(within(details).getByText(withLogo.highlights[0])).toBeDefined();
  const chips = within(within(details).getByRole("list", { name: "Tech stack" })).getAllByRole("listitem");
  expect(chips.map((chip) => chip.textContent)).toEqual(["Skill react", "Skill typescript"]);
  expect(view.getByRole("region", { name: "My Experience" })).toBeDefined();
});

test("ABOUT-05: one tab per group, wired to its panel", () => {
  const view = renderAbout();
  const tabs = view.getAllByRole("tab");
  expect(tabs.map((tab) => tab.textContent)).toEqual(["Category frontend", "Category tools"]);
  expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  expect(tabs[1]).toHaveAttribute("aria-selected", "false");
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
    expect(panel).toHaveAttribute("role", "tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
  }
});

test("ABOUT-11: the education card shows field, years and description", () => {
  const entry = makeEducation({
    institution: "Test School",
    logo: { src: "/images/test/school.png", alt: "Test School" },
  });
  const view = renderAbout({ education: [entry] });
  const section = within(view.getByRole("region", { name: "My Education" }));
  expect(section.getByRole("heading", { level: 3, name: "Test School" })).toBeDefined();
  expect(section.getByText(entry.field)).toBeDefined();
  expect(section.getByText(`Duration: ${formatYearRange(entry.startYear, entry.endYear)}`)).toBeDefined();
  expect(section.getByText(entry.description)).toBeDefined();
  expect(section.getByRole("img")).toHaveAttribute("alt", "Test School");
});
