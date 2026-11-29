# Projects (`/projects`)

Design: `design/Projects.png`. Decisions: D-09.

## Layout (≥ 1024)

```
                     Projects                    ← h1
               What I've been building.          ← subtitle
   ┌───────────────────────────────────────────┐ 700 px, large card (no chips, as designed)
   │                 cover                     │
   │ Portfolio                                 │
   │ summary…                 [↗ View Project] │
   └───────────────────────────────────────────┘
                   All Projects                  ← h2, only if non-featured projects exist
     ┌──────────────┐          ┌──────────────┐  2-column grid of grid cards
     │ cover        │          │ cover        │
     │ title  [tag] │          │ title  [tag] │
     └──────────────┘          └──────────────┘
                     footer
```

## Behavior

- The featured card uses `getFeaturedProject()`. If there are no projects at all, the featured card and "All Projects" are replaced by the
  empty-state text from `ui-strings` ("Projects are on their way. Check back soon.").
- "All Projects" uses `getNonFeaturedProjects()` and renders only when the list isn't empty. **At launch it is hidden** (only one project exists).
- Grid card: the whole card is a single link to `/projects/<slug>` (stretched title link), showing the first tag chip only. Hover/focus states per design-system.md.
- Images: featured cover is priority-loaded; grid covers lazy-load with `sizes` matching the grid.
- When this page lands, add it to `SHELL_PAGES` (`tests/e2e/support/pages.ts`) and `lighthouse/urls.cjs`, and set `prefetch: true` on its nav item in `src/lib/shell/navigation.ts` (D-41).
- Headings: the featured card title is an `h2` (it sits directly under the `h1`); grid card titles are `h3` under "All Projects".
- Header → featured card gap 40 px (ESTIMATED); featured card → "All Projects" 80 px (section gap). The "All Projects" section uses the scroll reveal.
- PROJ-03 runs only while the content has exactly one project. PROJ-06, and the grid part of PROJ-07, run once it has at least 2 (PROJ-06)
  or 1 (PROJ-07) non-featured projects. All of them count `content/projects/*.mdx`.

## Responsive rules

| Width | Featured card | Grid |
|---|---|---|
| < 768 | full width, button below summary (full width < 640) | 1 column |
| ≥ 768 | as design | 2 columns |

## Content needed

Only the portfolio project's frontmatter and cover (see project-detail.md). Future projects: one MDX file each.

## Acceptance criteria

All (e2e) unless marked otherwise.

- [x] **PROJ-01** The page has `h1` "Projects" followed by the subtitle "What I've been building."
- [x] **PROJ-02** The featured project card shows cover (non-empty `alt`), title, summary and a "View Project" link to `/projects/<featured slug>`.
- [x] **PROJ-03** With the launch content (1 project), there is no "All Projects" heading and no grid.
- [x] **PROJ-04** (unit, component render with fixture data) With 4 projects (1 featured), "All Projects" shows exactly the 3 non-featured projects, newest first, each card being exactly one link whose accessible name is the project title and whose href is `/projects/<slug>`.
- [x] **PROJ-05** With an empty project list (fixture), the empty-state text renders, with no featured card and no grid. (unit, component render)
- [x] **PROJ-06** The grid has 2 columns at 1440 × 900 and 1 column at 390 × 844. (e2e; written now but `test.skip` until real content has ≥ 2 non-featured projects)
- [x] **PROJ-07** Grid cover images have `loading="lazy"`; the featured cover doesn't.
- [x] **PROJ-08** axe reports no A/AA violations at 1440 × 900 and 390 × 844.
- [x] **PROJ-09** (ci) Lighthouse ≥ 95 in all four categories, mobile and desktop.
