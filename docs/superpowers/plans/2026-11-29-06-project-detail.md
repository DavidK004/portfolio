# Project detail page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/projects/[slug]`: header with View Project / View Code, gallery, MDX body with site typography, the side card, "More Projects" (hidden at launch), title/description metadata and a generated OG image. DETAIL-01 … DETAIL-12 pass.

**Architecture:** `src/app/projects/[slug]/page.tsx` is an async server component with `generateStaticParams` over `getProjects()`. It calls `getProjectBySlug` first and `notFound()` on `null`, then reads the body, tag skills and other projects. It passes plain data plus `body={<Body />}` to a synchronous `ProjectDetail` composition, so every state can be render-tested with fixtures (as `ProjectsOverview` is). The "All Projects" grid section is extracted into `ProjectGridSection` and reused for "More Projects". MDX elements are styled through `src/mdx-components.tsx`. The OG image is a file-convention `opengraph-image.tsx` that uses a shared `renderOgImage`, which seo-analytics.md reuses for the static pages.

**Tech Stack:** Next 16.4 App Router (`cacheComponents`, `ensureStatic = "navigation"`), React 19, `@next/mdx`, `next/og`, Tailwind v4, `next/image`, Vitest + Testing Library, Playwright + axe, Lighthouse CI.

**Spec:** `specs/project-detail.md` (also: `specs/design-system.md` → Typography `h1`/`h3`/`h4`/`subtitle`/`body`, Buttons, Tag chip, Project card (grid), Section heading; `specs/shell.md` → SHELL-04, SHELL-13, SHELL-21; `specs/seo-analytics.md` → Open Graph; D-09, D-27, D-33, D-38, D-40, D-41).

**Depends on:** projects plan (PR #11): `ProjectGridCard`, `ProjectsOverview`, `PageContent`, `SectionHeading`/`HEADING_CLASS_NAME`, `uiStrings.projects.viewProject`.

## Global Constraints

- **`dynamicParams` isn't available under Cache Components** (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/dynamicParams.md`). Don't export it. An unknown slug is rendered on request. The page, `generateMetadata` and the OG image each call `getProjectBySlug(slug)` first and call `notFound()` on `null`, **before** `getProjectBody` / `getOtherProjects`, which throw on unknown slugs. `notFound()` runs before streaming starts, so the status is 404. This becomes D-47 (Task 1).
- `generateStaticParams` returns `(await getProjects()).map(({ slug }) => ({ slug }))`. Under `ensureStatic = "navigation"` it must return ≥ 1 entry. D-09 guarantees that, and a content tree with zero projects fails the build loudly (recorded in D-47).
- Data reads only in the page and route files, through `@/lib/content` (D-40). Components are synchronous and take plain props.
- Copy goes in a new `uiStrings.projectDetail`: `viewCode: "View Code"`, `aboutProject: "About the project"`, `details: "Project details"` (the aside's name), `gallery: "Gallery"` (the gallery list's name), `skills: "Skills"`, `contributors: "Contributors"`, `information: "Information"`, `started: "Started"`, `finished: "Finished"`, `inProgress: "In progress"`, `moreProjects: "More Projects"`. "View Project" reuses `uiStrings.projects.viewProject`.
- Heading outline: `h1` project title → `h2` "About the project" (h3 style, left) → MDX `###` are `h3` → aside `h3`s (h4 style) → `h2` "More Projects" (centered `SectionHeading`) → grid card titles `h3`.
- Sizes (ESTIMATED from SingleProject.png at 1440): content column `max-w-225` (900 px), centered. `h1` is **left-aligned** (`text-[1.75rem]/9 font-bold text-fg sm:text-[2rem]/10`). Gallery tiles 430 × 300, so `aspect-[43/30]`, radius 16, gap 40 (`gap-10`). The images are full-page designs, so use `object-cover object-top`. Side card 310 px (`xl:grid-cols-[minmax(0,1fr)_19.375rem]`, `xl:gap-12`), `surface` bg, radius 16, padding 16, no border. Vertical gap between header, gallery and body row: 40 (`gap-10`). Top block → "More Projects": 80 (`PageContent`'s `gap-20`).
- `GALLERY_SIZES = "(min-width: 1280px) 430px, (min-width: 1024px) calc(50vw - 204px), (min-width: 768px) calc(50vw - 44px), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"` (expanded sidebar 304 px + padding 64 + gap 40 at `lg`; no sidebar at `md`).
- `text-base` is the colour `base`, not 16 px. Use explicit sizes such as `text-[1rem]/6`. Colours come from tokens only. Body text is `muted` on `base`. Never put `muted` on `chip`.
- External links (buttons, contributors, MDX `https:` links) follow SHELL-13: `target="_blank"`, `rel="noopener noreferrer"`, and the sr-only " (opens in new tab)". Reuse `ExternalLink`.
- Naming per CLAUDE.md. Test titles start with the criterion ID. E2E needs a build: `pnpm build:prelaunch`, then `pnpm test:e2e --grep <ID>`.

## Review Focus

1. **Unknown slug at request time.** `dynamicParams = false` isn't available, so `/projects/<anything>` reaches the page at runtime. Expected: a 404 (not a 500 from `getProjectBody` throwing, and not a 200), the same not-found UI as any unknown route, and nothing written to the standalone server's prerender output for that slug, so random slugs can't fill the disk. Test in Task 4 (DETAIL-01, two different unknown slugs plus a filesystem check).
2. **A project with only some links, or none.** The launch content has only `repo`. Expected: only "View Code" renders. With neither link, no empty button row (no stray gap). Test in Task 3 (DETAIL-03 unit, three fixtures) and Task 4 (DETAIL-03 e2e).
3. **A contributor without `url`.** Expected: plain text, not an `<a>` without `href` and not an empty link. Test in Task 3 (DETAIL-06 unit).
4. **Long unbroken words or URLs in the title, summary, body or a code block at 320 px.** Expected: no horizontal page scroll. Text wraps (`break-words`), and a `pre` scrolls inside itself and is keyboard-focusable. Test: SHELL-16 runs on `/projects/portfolio` once it's registered (Task 4), and the MDX mapping test in Task 2 checks the `pre`'s `tabindex="0"`.
5. **Mobile LCP on the detail page.** At 390 px the first gallery image sits right under the header and is the likely LCP element. Expected: images 1 and 2 load eagerly, image 1 has `fetchpriority="high"`, and `sizes` matches the rendered width. Test in Task 3 (DETAIL-04 unit). Measured in Task 6.

---

### Task 1: Branch, spec and decision updates

**Files:** Modify `specs/project-detail.md`, `specs/overview.md`, `specs/decisions.md`, `specs/design-system.md`, `specs/shell.md`. Add this plan file.

- [ ] **Step 1:** `git switch main && git pull && git switch -c feat/project-detail`
- [ ] **Step 2: `specs/decisions.md`.** Add **D-47 Unknown project slugs 404 through `notFound()`, not `dynamicParams`, Proposed**. Context: `dynamicParams` isn't available with `cacheComponents` (cite the Next doc path). Decision: as in Global Constraints. The page, `generateMetadata` and `opengraph-image` look the slug up first. Zero projects fails the build (`generateStaticParams` must return ≥ 1 under `ensureStatic`), which is acceptable because D-09 ships one project. Alternatives: turning Cache Components off (loses D-40); a `[slug]` sample param that always 404s (hides a broken content tree).
- [ ] **Step 3: `specs/project-detail.md`.**
  - Behavior: replace "`dynamicParams = false`. An unknown slug renders the 404 page with HTTP 404." with the D-47 wording. Do the same in the `overview.md` Routes table ("static (`generateStaticParams`; unknown slugs → `notFound()`, D-47)").
  - Add under Layout: the ESTIMATED sizes from Global Constraints, the heading outline, "the aside is named 'Project details'", and "the MDX body wrapper carries `data-prose`; inline links inside it are exempt from SHELL-21's 24 px check (WCAG 2.5.8 inline exception)".
  - DETAIL-01: "…responds with HTTP 404 and renders the same not-found page as `/this-page-does-not-exist` (Next's built-in one until not-found.md lands)."
  - Add **DETAIL-12** (build, e2e): "`/projects/portfolio` is prerendered at build time (`.next/server/app/projects/portfolio.html` exists), and a request for an unknown slug writes no prerender output for it."
  - Content needed: change the rows that `content/projects/portfolio.mdx` now fills to "in `portfolio.mdx`; review flags in content.md". Keep `links.live` (D-09) and the interim images (D-38) as they are.
- [ ] **Step 4: `specs/shell.md` SHELL-21.** Append: "Inline links in body text (`[data-prose]`, computed `display: inline`) are exempt (WCAG 2.5.8 inline exception)."
- [ ] **Step 5: `specs/design-system.md`.** Add `### Side card (project detail)`: `surface`, radius 16, padding 16, `h4`-style headings, chips with icons, contributor names `muted` underlined when linked. Add `### Prose (MDX body)`: `body` paragraphs, `h3`, lists with `muted` markers, links in `fg` underlined (hover `primary`), inline code `fg` on `field`, code blocks on `field` with a `line` border, radius 16, scrolling horizontally.
- [ ] **Step 6: Commit:** `git add specs docs/superpowers/plans/2026-11-29-06-project-detail.md && git commit -m "docs(project-detail): D-47 unknown slugs, layout sizes, DETAIL-12, SHELL-21 inline exemption"`

---

### Task 2: MDX typography and external button link

**Files:**
- Create: `src/components/mdx/mdx-elements.tsx`, `src/components/mdx/mdx-elements.test.tsx`
- Modify: `src/mdx-components.tsx`, `src/components/button-link.tsx`, `src/components/section-heading.tsx`, `content/ui-strings.ts`

**Interfaces:**
- Produces:
  - `MDX_ELEMENTS: MDXComponents` (`h3`, `p`, `ul`, `ol`, `li`, `a`, `code`, `pre`, `strong`). `useMDXComponents(components)` returns `{ ...MDX_ELEMENTS, ...components }`.
  - `MdxLink(props: ComponentProps<"a">)`: an `https:` href → `ExternalLink`. Anything else (`/…`, `#…`, `mailto:`) → a plain `<a>` with no `target`. Class: `text-fg underline underline-offset-2 hover:text-primary`.
  - `pre` mapping: `<pre tabIndex={0} className="overflow-x-auto rounded-2xl border border-line bg-field p-4 text-[0.875rem]/6 [&_code]:bg-transparent [&_code]:p-0">`. It's a keyboard-scrollable region, so it needs an `eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex` with that reason.
  - Other classes: `h3` `text-xl/7 font-bold text-fg mt-4 first:mt-0` · `p` `text-[1rem]/6 text-muted break-words` · `ul`/`ol` `list-disc`/`list-decimal pl-6 flex flex-col gap-2 marker:text-muted` · `code` `rounded bg-field px-1.5 py-0.5 font-mono text-[0.875em] text-fg break-words` · `strong` `font-semibold text-fg`.
  - `buttonClassName(variant: "primary" | "secondary", className?: string): string`, extracted from `ButtonLink`. Also `ExternalButtonLink({ href, variant, icon, children, className }: { href: \`https://${string}\`; variant; icon?: IconDefinition; children: ReactNode; className?: string })`, which renders `ExternalLink` with those classes and the icon.
  - `HEADING_SIZE_CLASS_NAME = "text-[1.75rem]/9 font-bold text-fg sm:text-[2rem]/10"`. `HEADING_CLASS_NAME` becomes `` `text-center ${HEADING_SIZE_CLASS_NAME}` `` (no visual change).
  - `uiStrings.projectDetail` (Global Constraints).

- [ ] **Step 1: Write `mdx-elements.test.tsx`.**
  - `SHELL-13: an https link in MDX opens in a new tab and says so`: render `<MdxLink href="https://example.com">Docs</MdxLink>` → the link has `target="_blank"`, `rel` contains `noopener` and `noreferrer`, and its accessible name is `"Docs (opens in new tab)"`.
  - `SHELL-13: internal, hash and mailto links in MDX stay in the tab`: for `/projects`, `#goal` and `mailto:a@b.example`, the link has no `target` attribute and its name is exactly the text.
  - `DETAIL-05: a code block is a keyboard-scrollable region` (Review Focus 4): render `MDX_ELEMENTS.pre` with a child `<code>` → `pre` has `tabindex="0"`.
- [ ] **Step 2:** `pnpm test src/components/mdx` → FAIL (module missing).
- [ ] **Step 3:** Implement per Interfaces. Refactor `ButtonLink` onto `buttonClassName`.
- [ ] **Step 4:** `pnpm test && pnpm lint && pnpm typecheck` → PASS. The home and projects render tests pass unchanged.
- [ ] **Step 5: Commit:** `git add src content && git commit -m "feat(project-detail): MDX typography, external button link"`

---

### Task 3: Detail components and the shared grid section (DETAIL-03/04/06/08 unit)

**Files:**
- Create: `src/components/project-detail/project-header.tsx`, `project-gallery.tsx`, `project-facts.tsx`, `project-detail.tsx`, `project-detail.test.tsx`, `src/components/project/project-grid-section.tsx`
- Modify: `src/components/projects/projects-overview.tsx`, `src/components/project/project-grid-card.tsx`, `src/components/project/featured-project-card.tsx`

**Interfaces:**
- Consumes: `ExternalButtonLink`, `HEADING_SIZE_CLASS_NAME`, `Chip`, `ExternalLink`, `isHttpsUrl` (`src/lib/urls.ts`), `formatLongDate`, `ProjectGridCard`/`ProjectGridItem`, `SectionHeading`, `Reveal`.
- Produces:
  - `ProjectGridSection({ headingId, heading, items }: { headingId: string; heading: string; items: ProjectGridItem[] })`. It returns `null` for an empty `items`. Otherwise it renders exactly today's `<Reveal><section aria-labelledby>…<ul>` from `ProjectsOverview`, which now calls it with `"all-projects-heading"`.
  - `ProjectHeader({ project }: { project: Project })`: `<div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">`. The title block is `<div className="flex min-w-0 flex-col gap-2">` holding `<h1 className={HEADING_SIZE_CLASS_NAME + " break-words"}>` and `<p>` (subtitle: `text-[1rem]/6 font-semibold text-muted break-words`). The actions block `<div className="flex flex-col gap-3 sm:flex-row md:shrink-0">` renders **only if at least one link exists**: View Project (`primary`, `faEye`) → `links.live`, then View Code (both hrefs narrowed with `isHttpsUrl`; the schema already guarantees https) (`secondary`, `faCode`) → `links.repo`, each `className="w-full sm:w-auto"`.
  - `GALLERY_SIZES` (Global Constraints) and `ProjectGallery({ images }: { images: ContentImage[] })`. It returns `null` when empty. Otherwise `<ul aria-label={uiStrings.projectDetail.gallery} className="grid grid-cols-1 gap-10 md:grid-cols-2">`, with each `<li className="relative aspect-[43/30] overflow-hidden rounded-2xl">` holding a `next/image` `fill`, `object-cover object-top`, `sizes={GALLERY_SIZES}`. Index 0: `loading="eager" fetchPriority="high"`. Index 1: `loading="eager"`. The rest: default lazy.
  - `ProjectFacts({ project, tagSkills }: { project: Project; tagSkills: Skill[] })`: `<aside aria-label={uiStrings.projectDetail.details} className="flex flex-col gap-6 self-start rounded-2xl bg-surface p-4">` with three groups, each an `h3` (`text-[1rem]/6 font-semibold text-fg`) plus content: Skills → `<ul className="flex flex-wrap gap-2">` of `Chip`s in `tagSkills` order. Contributors → a `<ul>` of names, an `ExternalLink` (`inline-flex min-h-6 items-center text-muted underline underline-offset-2 hover:text-fg`) when `url` is set, plain text otherwise. Information → `<p>{started} {formatLongDate(startedOn)}</p>` and `<p>{finished} {formatLongDate(finishedOn)}</p>` or `<p>{inProgress}</p>`.
  - `MORE_PROJECTS_LIMIT = 4` and `ProjectDetail({ project, tagSkills, body, moreProjects }: { project: Project; tagSkills: Skill[]; body: ReactNode; moreProjects: ProjectGridItem[] })`. It renders a fragment: `<div className="mx-auto flex w-full max-w-225 flex-col gap-10">` [ProjectHeader, ProjectGallery, `<div className="flex flex-col gap-10 xl:grid xl:grid-cols-[minmax(0,1fr)_19.375rem] xl:gap-12">` [`<section aria-labelledby="about-project-heading" className="flex min-w-0 flex-col gap-4">` with the `h2` (`text-xl/7 font-bold text-fg`) and `<div data-prose className="flex flex-col gap-4">{body}</div>`, then ProjectFacts]], followed by `ProjectGridSection` (`"more-projects-heading"`, `uiStrings.projectDetail.moreProjects`).
- Also in this task (D-41 and home carry-overs): remove `prefetch={false}` and its comment from `FeaturedProjectCard`'s View Project and `ProjectGridCard`'s title link (default prefetch, as `NavList` does for built pages). In `ProjectGridCard`, add `break-words` to the `min-w-0` column, and give the title link `inline-block`, so its measured box is the 24 px line, not the ~19 px inline content box that would fail SHELL-21 once a grid renders.

- [ ] **Step 1: Write `project-detail.test.tsx`.** Fixtures: `makeSkill` for `react`, `typescript`, `git`, and `makeProject`. `renderDetail(overrides, moreProjects = [])` renders `ProjectDetail` with `body={<p>Body text</p>}` and `tagSkills = pickSkillsByIds(skills, project.tags)`.
  - `DETAIL-03: View Project → links.live and View Code → links.repo, both external`: links "View Project (opens in new tab)" → `https://example.com` and "View Code (opens in new tab)" → `https://github.com/example/repo`, both `target="_blank"`.
  - `DETAIL-03: without links.live, View Project isn't rendered` (Review Focus 2): `links: { repo }` → no link named /View Project/, and View Code is present.
  - `DETAIL-03: with no links, the header has no actions`: `links: {}` → no link named `/^View /`, and the header `div` (the `h1`'s grandparent) has exactly 1 child element.
  - `DETAIL-04: one image per gallery entry, first two eager, first high priority`: 3 gallery images → list "Gallery" has 3 `img`s with their alts in order. Images 0 and 1 don't have `loading="lazy"`, image 2 does. Image 0 has `fetchpriority="high"`. Every `img` has `sizes` equal to `GALLERY_SIZES`.
  - `DETAIL-04: an empty gallery renders no gallery element`: `gallery: []` → `queryByRole("list", { name: "Gallery" })` is null.
  - `DETAIL-06: the aside lists skills, contributors and dates`: `tags: ["typescript", "react"]`, contributors `[{ name: "Ada", url: "https://ada.example" }, { name: "Linus" }]`, `startedOn: "2026-02-15"`, `finishedOn: "2026-03-01"`. Within complementary "Project details": h3s are `["Skills", "Contributors", "Information"]`. The chip texts are `["Skill typescript", "Skill react"]`. "Ada" is a link to `https://ada.example`. "Linus" is text, and `getAllByRole("link")` in the aside has length 1 (Review Focus 3). It shows the texts "Started 15 February 2026" and "Finished 1 March 2026".
  - `DETAIL-06: without finishedOn it says In progress`: `finishedOn: undefined` → "In progress" is present and no text matches /^Finished/.
  - `DETAIL-05: About the project is an h2 followed by the body`: the `h2` "About the project" exists, and "Body text" is inside `[data-prose]`.
  - `DETAIL-08: More Projects shows the 3 other projects newest first`: 4 projects (`a` 2024-01-01, `b` 2025-06-01, `c` 2024-06-01, `d` 2025-01-01), rendered for `a` with `moreProjects = pickOtherProjects(projects, "a", MORE_PROJECTS_LIMIT)` mapped to `{ project, tag }` → the region "More Projects" has 3 `listitem`s whose links are named `["Project b", "Project d", "Project c"]`.
  - `DETAIL-08: no other projects, no More Projects heading`: `moreProjects = []` → no heading "More Projects".
- [ ] **Step 2:** `pnpm test src/components/project-detail` → FAIL (modules missing).
- [ ] **Step 3:** Implement per Interfaces, including the `ProjectsOverview` refactor and the grid card / featured card edits.
- [ ] **Step 4:** `pnpm test && pnpm lint && pnpm typecheck` → PASS. The PROJ-04/05/07 render tests pass unchanged.
- [ ] **Step 5: Commit:** `git add src && git commit -m "feat(project-detail): header, gallery, side card, More Projects (DETAIL-03/04/06/08)"`

---

### Task 4: `/projects/[slug]` route, registry, E2E

**Files:**
- Create: `src/app/projects/[slug]/page.tsx`, `tests/e2e/project-detail.spec.ts`
- Modify: `tests/e2e/support/pages.ts`, `lighthouse/urls.cjs`, `tests/e2e/shell.spec.ts` (SHELL-21 exemption)

**Interfaces:**
- Consumes: `getProjects`, `getProjectBySlug`, `getProjectBody`, `getSkillsByIds`, `getOtherProjects`, `PageContent`, `ProjectDetail`, `MORE_PROJECTS_LIMIT`.

- [ ] **Step 1: Page.** `generateStaticParams` per Global Constraints. `generateMetadata({ params }: PageProps<"/projects/[slug]">)`: look up the project → `notFound()` or `{ title: project.title, description: project.summary }`. `ProjectPage`: look up the project → `notFound()`. Then `Promise.all([getProjectBody(slug), getSkillsByIds(project.tags), getOtherProjects(slug, MORE_PROJECTS_LIMIT)])`, then one `getSkillsByIds(others.map((other) => other.tags[0]))` zipped into `moreProjects`, as `/projects` does. Render `<PageContent><ProjectDetail … body={<Body />} /></PageContent>`.
- [ ] **Step 2: Registry (D-41).** Add `{ path: "/projects/portfolio", title: "Portfolio · David Katrinka", currentNav: "Projects" }` to `SHELL_PAGES`. Set `indexable: ["/", "/projects", "/projects/portfolio"]`.
- [ ] **Step 3: SHELL-21 exemption.** In `targetSizes`, also return `inlineInProse: getComputedStyle(element).display === "inline" && element.closest("[data-prose]") !== null`, and filter those out alongside `width > 1`. Update the comment to cite WCAG 2.5.8's inline exception.
- [ ] **Step 4: `tests/e2e/project-detail.spec.ts`.** `const PATH = "/projects/portfolio"`. `const source = readFileSync("content/projects/portfolio.mdx", "utf8")` and `const hasLiveLink = /\blive:/.test(source)`.
  - `DETAIL-01: an unknown slug responds 404 with the not-found page` (Review Focus 1): `page.goto("/projects/does-not-exist")` → status 404. `main` `innerText` equals that of `page.goto("/this-page-does-not-exist")` (also 404). `request.get("/projects/also-missing")` → 404. Then no entry starting with `does-not-exist` or `also-missing` exists under `.next/standalone/.next/server/app/projects/`. Before relying on that path, confirm with `find .next/standalone -name 'portfolio.html'` that this is where the standalone server keeps prerender output. If it isn't, use the directory that `find` reports.
  - `DETAIL-02: h1 is the project title, followed by the summary`: one `h1` "Portfolio". `h1 + p` is non-empty and equals `meta[name="description"]`'s `content`.
  - `DETAIL-03: View Code links to the repo; View Project only with a live link`: the link /^View Code/ has `href` matching `^https://github\.com/`, `target="_blank"`, and a name ending "(opens in new tab)". The link /^View Project/ has count `hasLiveLink ? 1 : 0`.
  - `DETAIL-04: gallery images load with alt text`: list "Gallery" → 4 `img`s, each `alt` matching `/\S/`. The first has `naturalWidth > 0` (poll).
  - `DETAIL-05: About the project is followed by the rendered MDX body`: heading level 2 "About the project". `[data-prose] p` count > 0. `[data-prose]` `innerText` matches none of `/^#{1,6} /m`, `/\*\*/`, `/\]\(/`.
  - `DETAIL-06: the aside lists skills, contributors and dates`: complementary "Project details" → h3s `["Skills", "Contributors", "Information"]`. Chip `listitem` texts are `["Next.js", "React", "TypeScript", "Tailwind CSS", "Playwright"]` (portfolio.mdx tag order). One contributor link, named "David Katrinka (opens in new tab)". The text "Started 28 November 2026", and "In progress".
  - `DETAIL-07: the aside is beside the body at 1440 and below it at 390`: compare the bounding boxes of `section[aria-labelledby="about-project-heading"]` and the aside. At 1440 × 900: `aside.x > body.x + body.width`. At 390 × 844: `aside.y >= body.y + body.height`.
  - `DETAIL-08: launch content has no More Projects`: `test.skip(projectCount !== 1, …)` (count `.mdx` files as in projects.spec.ts) → the heading "More Projects" has count 0.
  - `DETAIL-10: no axe violations at 1440 × 900 and 390 × 844` → `expectNoAxeViolations(page, PATH)`.
  - `DETAIL-12: the page is prerendered at build time`: `existsSync(".next/server/app/projects/portfolio.html")` is true.
- [ ] **Step 5:** `pnpm lint && pnpm typecheck && pnpm test` → PASS. Then `pnpm build:prelaunch`: the build output lists `/projects/[slug]` as prerendered with `/projects/portfolio`, and no `ensureStatic` error appears. Then `pnpm test:e2e --grep-invert @launch` → PASS (the SHELL suite now also covers `/projects/portfolio`: titles, SHELL-04 current nav, SHELL-13, SHELL-16 at 320 px, SHELL-17, SHELL-20 no-JS, SHELL-21). PROJ and HOME pass with prefetch now on.
- [ ] **Step 6: Commit:** `git add src/app tests lighthouse && git commit -m "feat(project-detail): /projects/[slug] route, registry, E2E (DETAIL-01..08/10/12)"`

---

### Task 5: `metadataBase` and the project OG image (DETAIL-09)

**Files:**
- Create: `src/lib/og/og-image.tsx`, `src/app/projects/[slug]/opengraph-image.tsx`
- Modify: `src/lib/indexing.ts`, `src/lib/indexing.test.ts`, `src/app/layout.tsx`, `tests/e2e/project-detail.spec.ts`

**Interfaces:**
- Produces:
  - `siteUrl(env: { SITE_URL?: string }): string` in `indexing.ts`: `SITE_URL`, or `https://portfolio.example` when it's unset or empty, with trailing slashes stripped. `robotsRules` uses it.
  - `OG_IMAGE_SIZE = { width: 1200, height: 630 }` and `renderOgImage({ title, subtitle, byline }: { title: string; subtitle: string; byline: string }): ImageResponse` from `next/og`, using the bundled default font (no file, no network). Background `#171725` (base), title 64 px `#ffffff`, subtitle 32 px `#858b98`, byline 28 px `#55f284`, padding 80, column layout with the byline at the bottom. The hex values are the design-system tokens. Keep them in one `OG_COLORS` constant with a comment naming the tokens (CSS variables don't reach Satori).

- [ ] **Step 1: Write the failing tests** in `indexing.test.ts`: `DETAIL-09: siteUrl strips trailing slashes and falls back to the placeholder` → `siteUrl({ SITE_URL: "https://davidkatrinka.com/" })` is `"https://davidkatrinka.com"`, and `siteUrl({})` and `siteUrl({ SITE_URL: "" })` are `"https://portfolio.example"`. The existing SEO-03 robots tests still pass.
- [ ] **Step 2:** `pnpm test src/lib/indexing` → FAIL. Implement `siteUrl`, refactor `robotsRules` → PASS.
- [ ] **Step 3: Layout.** Add `metadataBase: new URL(siteUrl({ SITE_URL: process.env.SITE_URL }))` to the root `generateMetadata`.
- [ ] **Step 4: OG route.** `opengraph-image.tsx` exports `size = OG_IMAGE_SIZE`, `contentType = "image/png"`, and a default `async function Image({ params }: { params: Promise<{ slug: string }> })`: look up the project → `notFound()`. Then `renderOgImage({ title: project.title, subtitle: project.summary, byline: \`${profile.name} · ${profile.role}\` })`. Read `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md` first. Build: if `next build` reports the image route as dynamic or fails the `ensureStatic` check, also export `generateStaticParams` from this file with the page's body.
- [ ] **Step 5: E2E.** Add `DETAIL-09: title and a working og:image` to `project-detail.spec.ts`: the page title is "Portfolio · David Katrinka". Read `meta[property="og:image"]` `content` and parse it as a URL. In Build A its origin is the placeholder, so `request.get(url.pathname + url.search)` → 200 with a `content-type` starting with `image/png`.
- [ ] **Step 6:** `pnpm lint && pnpm typecheck && pnpm test` → PASS. Then `pnpm build:prelaunch && pnpm test:e2e --grep "DETAIL|SEO|FOUND"` → PASS. Then `pnpm build:launch`: CONTENT-16's launch check passes (the og:image URL uses `http://127.0.0.1:3100`, not the placeholder). Open `/projects/portfolio/opengraph-image` once from the running build and look at it to confirm the title, summary and byline aren't clipped.
- [ ] **Step 7: Commit:** `git add src tests && git commit -m "feat(project-detail): metadataBase and generated OG image (DETAIL-09)"`

---

### Task 6: Lighthouse, ticks, memory, PR

**Files:** Modify `specs/project-detail.md`. Memory (outside the repo): `content-plan-carryovers.md`, `shell-plan-carryovers.md`, `home-plan-carryovers.md`.

- [ ] **Step 1:** `pnpm build:launch && pnpm lhci`. All covered URLs, including `/projects/portfolio`, score ≥ 0.95 in all four categories on both presets. Note the mobile Performance median and LCP element for `/projects/portfolio` (`.lighthouseci/mobile/`). If Accessibility flags the named `<aside>` inside `<main>` (`landmark-complementary-is-top-level`), stop and report it. Don't swap the element without a spec change.
- [ ] **Step 2:** `pnpm verify` → all green.
- [ ] **Step 3: Tick** DETAIL-01 … DETAIL-12 in `specs/project-detail.md`.
- [ ] **Step 4: Commit:** `git add specs/project-detail.md && git commit -m "docs: tick DETAIL-01..12"`
- [ ] **Step 5: Memory.** In `content-plan-carryovers.md`, remove the project-detail bullet (done: D-47, DETAIL-12). In `shell-plan-carryovers.md`, remove the SHELL-21 inline-link bullet. In `home-plan-carryovers.md`, remove the prefetch bullet and the `break-words` minor (done). Add the measured detail-page mobile score, and note that the grid title link is now `inline-block` for SHELL-21.
- [ ] **Step 6:** Push `feat/project-detail` and open the PR. The body covers what landed, D-47 (why there's no `dynamicParams`), the OG image as the seed of seo-analytics.md's renderer, and the Lighthouse numbers. Wait for `verify`.
