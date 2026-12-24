# Project detail (`/projects/[slug]`)

Design: `design/SingleProject.png`. Decisions: D-09, D-27, D-33, D-38, D-54.

## Layout (≥ 1280)

```
 Portfolio                                   [👁 View Project] [</> View Code]   ← h1 + actions
 summary…
 ┌─────────────┐ ┌─────────────┐
 │ gallery 1   │ │ gallery 2   │    2×2 gallery (0–4 images)
 ├─────────────┤ ├─────────────┤
 │ gallery 3   │ │ gallery 4   │
 └─────────────┘ └─────────────┘
 About the project (h2)                  ┌ side card (aside) ───────┐
 MDX body…                               │ Skills (h3)   [chips…]   │
                                         │ Contributors (h3)        │
                                         │ Information (h3)         │
                                         │ Started 15 February 2026 │
                                         │ Finished … / In progress │
                                         └──────────────────────────┘
                   More Projects (h2)    ← up to 4 grid cards; hidden when none
                       footer
```

Sizes (ESTIMATED from SingleProject.png at 1440):

- The content column is `max-w-225` (900 px), centered. The `h1` is left-aligned (`1.75rem/2.25rem` bold, `2rem/2.5rem` from 640).
- Gallery tiles are 430 × 300 (`aspect-[43/30]`), radius 16, gap 40. The images are designs, so they use `object-cover object-top`. Gallery source images are cropped to 43:30 (the part the tile shows), because the extra height is never visible and costs mobile LCP (D-48).
- The side card is 310 px wide (`xl:grid-cols-[minmax(0,1fr)_19.375rem]`, `xl:gap-12`), `surface` bg, radius 16, padding 16, no border.
- The vertical gap between header, gallery and body row is 40. From the top block to "More Projects" it is 80.

Heading outline: `h1` project title, then `h2` "About the project" (`h3` style, left-aligned), then the MDX `###` as `h3`, then the aside's `h3`s (`h4` style),
then `h2` "More Projects" (centered section heading), then the grid card titles as `h3`.

The aside is named "Project details". The MDX body wrapper carries `data-prose`; inline links inside it are exempt from SHELL-21's 24 px check (WCAG 2.5.8 inline exception).

## Behavior

- Static page per slug (`generateStaticParams`). An unknown slug never reaches the page: `src/proxy.ts` rewrites it to the prerendered 404, which is server-rendered with HTTP 404 (D-54). `notFound()` stays in the page, `generateMetadata` and `opengraph-image` as a fallback. `dynamicParams` isn't used.
- Nothing is rendered or written to disk or memory for an unknown slug, because the proxy answers first (D-54). The slug list is read once when `next.config` loads, so under `pnpm dev` a newly added `content/projects/<slug>.mdx` 404s until the dev server restarts; production can't drift, because the build reads the same directory.
- "View Project" (primary, eye icon) → `links.live`; "View Code" (secondary, code icon) → `links.repo`. Each renders only if its link exists.
  Both are external links (new tab).
- Gallery: `gallery` images in a 2-column grid, each with `alt`, lazy-loaded except the first two. No lightbox (D-33). Omitted if the gallery is empty.
- Body: the MDX content rendered with the site's typography (paragraphs, lists, links, inline code, code blocks, h3).
  A body `#` or `##` heading (outside fenced code) fails content loading, naming the file and line, because the page owns `h1` and `h2` (`findBodyHeadingProblems`, `src/lib/content/projects.ts`).
- Side card (`<aside>`):
  - Skills: every tag as a chip with its icon.
  - Contributors: names, linked when `url` is set.
  - Information: "Started 15 February 2026", plus "Finished …" or "In progress".
- More Projects: `getOtherProjects(slug, 4)` as grid cards; the section is omitted when empty (**hidden at launch**).
- Metadata: title = project title, description = summary, OG image generated from title + summary (seo-analytics.md).
- When this page lands, add it to `SHELL_PAGES` (`tests/e2e/support/pages.ts`) and `/projects/portfolio` to `lighthouse/urls.cjs` (DETAIL-11 requires Lighthouse) (D-41).
- When this page lands, set `prefetch` on FeaturedProjectCard's View Project link (D-41).

## Responsive rules

| Width | Header | Gallery | Body + side card | More Projects |
|---|---|---|---|---|
| < 640 | buttons below title, full width, stacked | 1 column | stacked, side card below | 1 column |
| 640–767 | buttons below title, side by side | 1 column | stacked | 1 column |
| 768–1279 | buttons right of title | 2 columns | stacked | 2 columns |
| ≥ 1280 | as design | 2 columns | side by side (body ~560 px, card ~310 px) | 2 columns |

## Content needed: the portfolio project (`content/projects/portfolio.mdx`)

| Field | Status |
|---|---|
| title | in `portfolio.mdx` |
| summary | in `portfolio.mdx`; **[check]** awaiting David's review (content.md) |
| tags | in `portfolio.mdx` |
| startedOn / finishedOn | in `portfolio.mdx`; **[check]** start date awaiting David's review (content.md) |
| contributors | in `portfolio.mdx` |
| links | repo = https://github.com/DavidK004/portfolio (public); `links.live` is omitted until the domain exists, so "View Project" is hidden (D-09) |
| cover + up to 4 gallery images, with alt text | interim (D-38): the Figma exports, `design/Home.png` as cover and Projects, SingleProject, AboutMe, Contact as gallery, with alt text naming them as designs; replaced by real screenshots before launch |
| body | in `portfolio.mdx` |

## Acceptance criteria

All (e2e) unless marked otherwise. Tests use `/projects/portfolio`.

- [x] **DETAIL-01** `/projects/does-not-exist` responds with HTTP 404 and renders the same not-found page as `/this-page-does-not-exist`.
- [x] **DETAIL-02** The page has `h1` equal to the project title, followed by the summary.
- [x] **DETAIL-03** "View Project" links to `links.live` and "View Code" to `links.repo`, both following SHELL-13; with a fixture lacking `links.live`, "View Project" isn't rendered (unit, component render).
- [x] **DETAIL-04** The gallery renders one image per `gallery` entry, each with non-empty `alt`; with an empty gallery (fixture), no gallery element is rendered (unit).
- [x] **DETAIL-05** An `h2` "About the project" is followed by the MDX body rendered as HTML (at least one `<p>`), with no raw Markdown syntax visible.
- [x] **DETAIL-06** The `aside` contains headings "Skills", "Contributors", "Information"; one chip per tag in frontmatter order; one entry per contributor; the text "Started" followed by `formatLongDate(startedOn)`; and "Finished <date>" or "In progress".
- [x] **DETAIL-07** At 1440 × 900 the aside is to the right of the body (its `left` is greater than the body's `right`); at 390 × 844 it is below the body.
- [x] **DETAIL-08** (e2e) With the launch content, no "More Projects" heading is rendered. (unit, component render) With 4 projects as fixture data, it shows exactly the 3 other projects, newest first.
- [x] **DETAIL-09** `<title>` is "Portfolio · David Katrinka"; `og:image` points to an image that responds 200 with an `image/png` content type.
- [x] **DETAIL-10** axe reports no A/AA violations at 1440 × 900 and 390 × 844.
- [x] **DETAIL-11** (ci) Lighthouse ≥ 95 in all four categories, mobile and desktop.
- [x] **DETAIL-12** (build, e2e) `/projects/portfolio` is prerendered at build time (`.next/server/app/projects/portfolio.html` exists), and a request for an unknown slug writes no prerender output for it.
