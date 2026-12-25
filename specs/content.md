# Content model and data layer

Covers every piece of content the pages render, where it lives, how it is validated, and the helpers pages use to read it.
This is "real logic", so it is built test-first (Vitest). Decisions: D-07, D-08, D-09, D-10, D-38, D-40.

Each criterion is tagged with how it is verified: **(unit)** Vitest, **(e2e)** Playwright, **(ci)** a pipeline step.

## Files

| File | Holds |
|---|---|
| `content/profile.ts` | name, role, tagline, about lead, status, avatar, photo, email, socials, CV path |
| `content/skills.ts` | skill categories (ordered) and skills |
| `content/experience.ts` | jobs and internships |
| `content/education.ts` | education entries |
| `content/projects/<slug>.mdx` | one project per file: exported `frontmatter` + MDX body |
| `content/ui-strings.ts` | all UI copy: headings, button labels, form labels, messages, empty states |
| `public/images/...` | avatar, photo, logos, project covers and gallery images |
| `public/cv/david-katrinka-cv.pdf` | CV |

## Schemas (Zod, in `src/lib/content/schemas.ts`)

**Profile**: `name`, `role` ("Junior Frontend Developer"), `tagline` (hero subtitle and the home meta description, SEO-01: 50–90 chars), `about` (About lead, ≤ 400 chars),
`status {text, availableForWork: boolean}` (text ≤ 24 chars so it fits the sidebar), `avatar {src, alt}`, `photo {src, alt}`, `email`, `socials {github, linkedin, telegram}` (https URLs),
`cvPath` (starts with `/cv/` and ends with `.pdf`).

**Skill categories**: an ordered array of `{ id, label }`. Drafted: `frontend` Frontend, `ui` UI & Styling, `data` Data, Forms & Auth, `backend` Backend, `embedded` Embedded, `tools` Tools & Process (see `content-drafts/skills.md`).

**Skill**: `id` (kebab-case, unique), `name`, `category` (a category id), `description` (≤ 60 chars, one line on the card),
`icon` (optional: a Simple Icons slug, or a path to a local `.svg` under `public/`; absent means the generic icon, for skills with no Simple Icons logo such as Module Federation, MSAL, C# or Scrum), `featured: boolean`, `order: number` (within category).

**Experience**: `id`, `employer`, `employmentType` (`full-time` | `internship` | `freelance`), `logo {src}` optional (decorative, since the employer name is shown next to it; without a logo a generic briefcase icon is shown), `position`,
`start` (`YYYY-MM`), `end` (`YYYY-MM` or `null` = present), `highlights` (1–4 strings, ≤ 160 chars each), `tech` (skill ids).

**Education**: `id`, `institution`, `logo {src, alt}`, `field`, `startYear`, `endYear` (or `null`), `description` (≤ 500 chars).

**Project frontmatter**: `title`, `summary` (50–120 chars; it is the page's meta description, SEO-01), `featured` (optional boolean), `startedOn` (`YYYY-MM-DD`),
`finishedOn` (optional `YYYY-MM-DD`; absent = in progress), `tags` (≥ 1 skill ids; order = display order),
`contributors` (≥ 1 `{name, url?}`), `links {live?, repo?}` (https URLs), `cover {src, alt}`, `gallery` (0–4 `{src, alt}`).
The slug comes from the file name (kebab-case).

Range ends can't precede starts: `finishedOn ≥ startedOn`, `end ≥ start`, `endYear ≥ startYear`.

Alt text rules: non-empty for every content image except experience logos. Never "image of…".

## Data-layer helpers (`src/lib/content`)

`getProfile`, `getSkillCategories`, `getSkills(category?)`, `getSkillsByIds(ids)`, `getFeaturedSkills`, `getExperience`, `getEducation`,
`getProjects`, `getFeaturedProject`, `getNonFeaturedProjects`, `getProjectBySlug` (returns `null` for an unknown slug), `getProjectBody(slug)`,
`getOtherProjects(slug, limit = 4)`, `formatMonthRange`, `formatLongDate`, `formatYearRange`.

`getSkillsByIds(ids)` returns the skills with these ids, in the given order. An unknown id throws. Integrity validation already guarantees that project tags and experience `tech` ids exist.

The module is split in two: `index.ts` is server-only (the getters, which read the filesystem); `shared.ts` holds the formatters, `uiStrings` and types, and is client-safe.
Caching mechanics for the getters: D-40.

## Content you still need to write or provide

Drafts written 2026-11-28 from the CV and LinkedIn are in `content-drafts/` (source material only; they get converted into
`content/` and `public/` during implementation). Items marked **[check]** in the drafts are awaiting David's review.

| Item | Status |
|---|---|
| Profile: tagline, About paragraph | in repo (`content/profile.ts`); **[check]** awaiting David's review |
| Status | in repo: "Currently at HTEC" without the green dot (`availableForWork: false`); **[check]** wording awaiting David's review |
| Avatar (`pfp.jpg`) and portrait (resized) | in repo (`public/images/`) |
| Public email | in repo: david.katrinka@outlook.com |
| GitHub, LinkedIn, Telegram URLs | in repo (`content/profile.ts`) |
| Skills: 6 categories, descriptions, featured React / TypeScript / TanStack Query | in repo (`content/skills.ts`); **[check]** Next.js / DRF / GitHub / Jest descriptions awaiting David's review |
| Skill icons | in repo: Simple Icons slugs; skills without a logo use the generic icon; **[check]** TanStack Query icon: `tanstack` (TanStack logo) chosen over `reactquery`, awaiting David's review |
| Experience: HTEC Junior Software Engineer, freelance, HTEC React Developer internship | in repo (`content/experience.ts`); **[check]** position labels and HTEC project ↔ role mapping awaiting David's review |
| HTEC logo, VTŠ logo | in repo (`public/images/`; raster, SVG would be better if available) |
| Education: VTŠ Subotica, Computer Science, 2023–2026, grade 9.8/10 | in repo (`content/education.ts`); **[check]** institution name, exact degree title and description awaiting David's review |
| CV PDF | in repo (`public/cv/david-katrinka-cv.pdf`) as an interim version; David supplies the final CV (role title matching "Junior Frontend Developer", not the employer template) before launch |
| Project "portfolio" | in repo (`content/projects/portfolio.mdx`); **[check]** summary and start date awaiting David's review; project screenshots replace the Figma exports before launch (D-38) |
| `links.live` for the portfolio project | add once the domain exists |
| UI strings | drafted during implementation from these specs; you review them |

## Acceptance criteria

- [x] **CONTENT-01** (unit) Invalid content (wrong type, missing required field, over-long text, bad date, non-https URL) makes the loader throw an error naming the file and the field path, so `pnpm build` fails.
- [x] **CONTENT-02** (unit) A project tag or experience `tech` id that doesn't exist in `skills.ts` fails validation, naming the unknown id.
- [x] **CONTENT-03** (unit) More than one project with `featured: true` fails validation.
- [x] **CONTENT-04** (unit) `getFeaturedProject` returns the flagged project; if none is flagged, the newest by `startedOn`; if there are no projects, `null`.
- [x] **CONTENT-05** (unit) `getProjects` returns projects newest first by `startedOn`, ties broken by `title` ascending.
- [x] **CONTENT-06** (unit) `getNonFeaturedProjects` returns every project except the one `getFeaturedProject` returns, in `getProjects` order; with 0 or 1 project it returns `[]`.
- [x] **CONTENT-07** (unit) `getOtherProjects(slug, 4)` excludes `slug`, returns at most 4, newest first; for an unknown slug it throws.
- [x] **CONTENT-08** (unit) `formatMonthRange("2025-09", "2025-11")` → `"Sep 2025 – Nov 2025"` (en dash with spaces); `formatMonthRange("2025-09", null)` → `"Sep 2025 – Present"`; a start after the end throws.
- [x] **CONTENT-09** (unit) `formatLongDate("2026-02-15")` → `"15 February 2026"`; an invalid date throws.
- [x] **CONTENT-10** (unit) Every `src` referenced in content resolves to an existing file under `public/`; a missing file fails validation, naming the path.
- [x] **CONTENT-11** (unit) Exactly 3 skills have `featured: true`; any other count fails validation.
- [x] **CONTENT-12** (ci) ESLint `no-restricted-imports` forbids importing `content/*` from anywhere except `src/lib/content`; `pnpm lint` fails on a violation.
- [x] **CONTENT-13** (unit) Skill ids, experience ids, education ids and project slugs are unique; duplicates fail validation.
- [x] **CONTENT-14** (unit) `getExperience` returns entries newest first by `start`.
- [x] **CONTENT-15** (unit) `getSkills(category)` returns that category's skills by `order`; `getSkillCategories` returns only categories that have at least one skill, in declared order.
- [x] **CONTENT-16** (ci) No production content contains "lorem ipsum" (case-insensitive) or the placeholder email domain `portfolio.example` once `ALLOW_INDEXING=true`. `pnpm build` runs `scripts/check-launch-content.ts` after `next build`. When `ALLOW_INDEXING=true` it scans the prerendered output (`.next/server/app/**/*.{html,rsc,body}`) and fails on either string, so CI's Build B and any production build are covered.
- [x] **CONTENT-17** (unit) `formatYearRange(2023, 2026)` → `"2023 – 2026"`; `formatYearRange(2023, null)` → `"2023 – Present"`; a start after the end throws.
