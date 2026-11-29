# About (`/about`)

Design: `design/AboutMe.png`. Decisions: D-24, D-25, D-31.

## Layout (≥ 1024)

```
 About me (h1)                                         ┌────────┐
 Lead paragraph (lead style, muted)…                   │ photo  │ 150×225, radius 24
 [📄 View CV]                                          └────────┘
                                                        Contact me (h2, small)
                                                  GitHub LinkedIn Telegram Email

                      My Skills (h2)
   [ Frontend | UI & Styling | Data, Forms & Auth | Backend | Embedded | Tools & Process ]  ← tablist
   [card] [card] [card]
   [card] [card] [card]

                    My Experience (h2)
   ┌──────────────────────────────────────────────────────────┐
   │        Employer       Duration             Position      │ ← column header (≥ 768)
   ├──────────────────────────────────────────────────────────┤
   │ [logo] HTEC           Apr 2026 – Present   Junior Software Engineer ⌄ │ ← disclosure button
   │   • highlight …  [chips]                                 │ ← when expanded
   └──────────────────────────────────────────────────────────┘

                    My Education (h2)
   ┌──────────────────────────────────────────────────────────┐
   │  [VTŠ logo]   Subotica Tech – College of Applied Sciences│
   │               Computer Science                           │
   │               2023 – 2026                                │
   │               description…                               │
   └──────────────────────────────────────────────────────────┘
                         footer
```

## Behavior

- **View CV:** a link to `profile.cvPath` that opens in a new tab. Accessible name "View CV (PDF, opens in new tab)". Umami event `cv-open`.
- **Social row:** labelled "Contact me" (visually small, as designed). Four links (GitHub, LinkedIn, Telegram, Email), each icon + visible label. Email is `mailto:`.
- **Skills tabs:**
  - One tab per category from `getSkillCategories()`, with automatic activation.
  - The first tab is selected by default.
  - ←/→ move between tabs and wrap around; Home/End jump to the first/last.
  - Only the selected tab has `tabindex="0"`.
  - Each tab panel has `role="tabpanel"`, is labelled by its tab, and is focusable when it contains no focusable elements.
  - Without JS, all categories render as stacked sections with h3 headings (progressive enhancement).
- **Experience:**
  - `getExperience()`, newest first.
  - Each entry is an `<li>`. The toggle is a full-row `<button aria-expanded aria-controls>` whose accessible name includes employer, position and duration.
  - Collapsed by default. Expanding reveals highlights (a bulleted list) and tech chips.
  - The column header row is visual only (`aria-hidden`), because each entry's button text already contains the field values.
  - Without JS, entries render expanded.
- **Education:** `getEducation()`, one card per entry. The logo has alt = institution name.
- **Empty states:** if experience or education is empty, that whole section (heading included) is omitted.
- When this page lands, add it to `SHELL_PAGES` (`tests/e2e/support/pages.ts`) and `lighthouse/urls.cjs`, and set `prefetch: true` on its nav item in `src/lib/shell/navigation.ts` (D-41).

## Responsive rules

| Width | Intro | Skills grid | Experience | Education card |
|---|---|---|---|---|
| < 640 | photo above text, centered; social row wraps 2×2 | 1 column; tablist scrolls horizontally with visible overflow cue | stacked cards: employer + logo, position, duration on separate lines | logo above text |
| 640–767 | same | 2 columns | stacked cards | logo above text |
| 768–1279 | text left, photo right | 2 columns | table look | logo left |
| ≥ 1280 | as design | 3 columns | table look | as design |

## Content needed

| Item | Status |
|---|---|
| About lead paragraph (≤ 400 chars, frontend-focused; the design text reads like an agency pitch) | drafted in `content-drafts/`, awaiting review |
| Portrait photo + alt | provided |
| CV PDF | provided |
| Socials + email | provided |
| Skills per category, descriptions | drafted in `content-drafts/`, awaiting review |
| Experience entries (Htec + any others), highlights, tech | drafted in `content-drafts/`, awaiting review |
| Education: years, description | drafted in `content-drafts/`, awaiting review |
| Htec and VTŠ logos | to provide (usage confirmed OK) |

## Acceptance criteria

All (e2e) unless marked otherwise.

- [ ] **ABOUT-01** The page has `h1` "About me" followed by the `profile.about` paragraph.
- [ ] **ABOUT-02** "View CV" links to `profile.cvPath`, follows SHELL-13, and a request to that URL returns 200 with `content-type: application/pdf`.
- [ ] **ABOUT-03** The portrait image has the `alt` from `profile.photo.alt` (non-empty).
- [ ] **ABOUT-04** The social row contains exactly 4 links named GitHub, LinkedIn, Telegram, Email, with hrefs from profile (`mailto:` for Email).
- [ ] **ABOUT-05** The skills section has one `tablist` with one `tab` per non-empty category in declared order; the first tab has `aria-selected="true"`, and the visible `tabpanel` lists exactly that category's skills.
- [ ] **ABOUT-06** With focus on the first tab: ArrowRight selects and focuses the second tab; ArrowLeft from the first selects the last; End selects the last; Home selects the first; only the selected tab has `tabindex="0"`.
- [ ] **ABOUT-07** With JavaScript disabled, every category's skills are visible under an `h3` with the category name.
- [ ] **ABOUT-08** Experience entries are in newest-first order; each toggle button's accessible name contains the employer, position and `formatMonthRange` duration.
- [ ] **ABOUT-09** Each toggle starts with `aria-expanded="false"` and its highlights hidden; Enter or Space sets `aria-expanded="true"` and shows the highlights list and tech chips; a second activation hides them.
- [ ] **ABOUT-10** At 1440 × 900 the "Employer / Duration / Position" header row is visible; at 390 × 844 it isn't, and each entry's fields are stacked vertically.
- [ ] **ABOUT-11** The education card shows the institution, field, `formatYearRange` years and description, and the logo `alt` equals the institution name.
- [ ] **ABOUT-12** The skills grid shows 3 columns at 1440 × 900, 2 at 768 × 1024, 1 at 390 × 844.
- [ ] **ABOUT-13** axe reports no A/AA violations at 1440 × 900 and 390 × 844, with all experience entries expanded and with each tab selected in turn.
- [ ] **ABOUT-14** (ci) Lighthouse ≥ 95 in all four categories, mobile and desktop.
