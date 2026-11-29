# Home (`/`)

Design: `design/Home.png`. Shell: shell.md. Decisions: D-01, D-09, D-31.

## Layout (≥ 1024, main area)

```
                 Hi, I'm David                    ← h1 line 1, "David" in Primary
          Junior Frontend Developer               ← h1 line 2, "Frontend" in Primary
  React & TypeScript apps for industrial automation and HR tech.   ← subtitle
          [👤 About Me]  [📁 View Projects]        ← primary → /about, secondary → /projects

                 Latest Project                   ← h2
   ┌───────────────────────────────────────────┐  700 px
   │                cover image                │
   ├───────────────────────────────────────────┤
   │ Portfolio [Next.js][TypeScript][Tailwind] │
   │ summary…                  [↗ View Project]│
   └───────────────────────────────────────────┘

                 Featured Skills                  ← h2
     [React card]   [TypeScript card]   [Next.js card]
                     footer
```

## Behavior

- The hero text is server-rendered and never animated. The Latest Project cover is the LCP element (Lighthouse, mobile and desktop): it is
  loaded eagerly with `fetchPriority="high"` and is never hidden on load (D-46). Inter is preloaded via `next/font`.
- The h1 is one element with two lines (a `<br>` or block spans), read as "Hi, I'm David Junior Frontend Developer". The Primary color on "David"
  and "Frontend" is decorative.
- Latest Project uses `getFeaturedProject()`: cover (loaded eagerly with `fetchPriority="high"`, it's above the fold on large screens), title, up to 3 tag chips with
  icons, summary, and "View Project" linking to `/projects/<slug>`. If there are no projects, the whole section, heading included, is omitted.
- Featured Skills uses `getFeaturedSkills()`: 3 skill cards (icon, category badge, name, description). Non-interactive.
- Hero copy: line 1 is `uiStrings.home.heroGreeting`, line 2 is `profile.role`. The accent words (`heroGreetingAccent`, `heroRoleAccent`) must occur in their line, or the build fails. The two lines are joined by a space and a `<br>`, so the text and accessible name read with a space between them.
- Tag chips are `getSkillsByIds(project.tags.slice(0, 3))`: name plus 12 px icon.
- The h3 inside each card is the project title or the skill name.
- Scroll reveal on Latest Project and Featured Skills (not on the hero).
- The home e2e asserts that `/` has ≥ 2 `[data-reveal]` sections, so the reveal checks in SHELL-15/20 aren't vacuous.

## Responsive rules

| Width | Hero | Project card | Skills grid |
|---|---|---|---|
| < 640 | display 40 px, buttons stacked full-width | cover on top; chips wrap; button full-width below summary | 1 column |
| 640–1279 | display 48 px at 640–1023, scales to 64 px at ≥ 1024; buttons side by side | button right of summary from 768 | 2 columns (3rd card wraps) |
| ≥ 1280 | as design | as design | 3 columns |

## Content needed

| Item | Status |
|---|---|
| Hero line 1/2 | decided: "Hi, I'm David" / "Junior Frontend Developer" |
| Subtitle | draft above, you confirm |
| Featured project | the portfolio project (project-detail.md) |
| 3 featured skills with one-line descriptions | drafted: React, TypeScript, TanStack Query (`content-drafts/skills.md`) |

## Acceptance criteria

All (e2e) unless marked otherwise.

- [x] **HOME-01** The page has one `h1` whose text content is "Hi, I'm David Junior Frontend Developer" (whitespace-normalized).
- [x] **HOME-02** The subtitle below the h1 equals `profile.tagline`.
- [x] **HOME-03** "About Me" is a link to `/about` and "View Projects" is a link to `/projects`; both are reachable by Tab in that order after the h1.
- [x] **HOME-04** The "Latest Project" `h2` is followed by a card showing the featured project's cover image (non-empty `alt`), title, summary, at most 3 tag chips, and a "View Project" link to `/projects/portfolio`.
- [x] **HOME-05** With an empty project list (fixture), the Latest Project section and heading don't render. (unit, component render)
- [x] **HOME-06** The "Featured Skills" `h2` is followed by exactly 3 skill cards, matching `getFeaturedSkills()` in order, each with name, category badge and description; skill icons are decorative (`aria-hidden` or empty `alt`).
- [x] **HOME-07** The h1 has no reveal/animation class and is visible in the first rendered frame (opacity 1 at `DOMContentLoaded`).
- [x] **HOME-08** At 1440 × 900 the skills grid shows 3 columns; at 768 × 1024, 2 columns; at 390 × 844, 1 column (by comparing card `offsetTop` values).
- [x] **HOME-09** At 390 × 844 the hero buttons are stacked, and nothing overflows horizontally.
- [x] **HOME-10** axe reports no WCAG 2.0/2.1/2.2 A or AA violations at 1440 × 900 and 390 × 844.
- [x] **HOME-11** (ci) Lighthouse ≥ 95 in all four categories on `/` for the mobile and desktop presets.
