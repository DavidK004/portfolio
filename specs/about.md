# About (`/about`)

Design: `design/AboutMe.png`. Decisions: D-24, D-25, D-31, D-50.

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

### Sizes, outline and IDs (ESTIMATED from AboutMe.png at 1440)

- Content column 900 px, centered. Intro: text column ≤ 416 px (`h1` → lead 16, lead → button 24), photo 150 × 225 radius 24, then
  "Contact me" and the social row, centered under the photo. Lead: `lead` style. Below 768 the photo column comes first and everything is centered.
- Tab bar: centered pill on `surface`; tabs 40 px tall (44 below 1024), padding-x 20, `button` text in `fg`; the active tab has a 2 px
  `tab-indicator` bottom border. Heading → tab bar 24, tab bar → cards 28. Skills grid as on Home (250 px cards, gaps 48 / 32).
- Experience: `surface`, radius 16; header row 20/28/700 `fg`; rows padding 16 × 24 with 1 px `muted` dividers; row text 16/24/600
  `muted`; logo 32 × 32. Columns from 768: logo, Employer, Duration, Position, chevron. Below 768 each row stacks employer + logo,
  position, duration.
- Education: `surface`, radius 16, padding 24 (48 from 768); logo 220 px wide; institution 16/24/600 `fg`; field and
  "Duration: …" 14/20/600 `muted`; description 14/20 `muted`.
- Heading outline: `h1` "About me" → `h2` "Contact me" (`small` style) → `h2` "My Skills" → `h3` category (visible without JS,
  `sr-only` with JS) → `h4` skill names → `h2` "My Experience" → `h2` "My Education" → `h3` institution.
- IDs: `skills-tab-<categoryId>`, `skills-panel-<categoryId>`, `experience-<entryId>-details`.

## Behavior

No-JS fallbacks follow D-50: the server renders the JS layout, and CSS under `html[data-js]` hides what JS takes over.

- **View CV:** a link to `profile.cvPath` that opens in a new tab. Accessible name "View CV (PDF, opens in new tab)". Umami event `cv-open`.
- **Social row:** labelled "Contact me" (visually small, as designed). Four links (GitHub, LinkedIn, Telegram, Email), each icon + visible label. Email is `mailto:`.
- **Skills tabs:**
  - One tab per category from `getSkillCategories()`, with automatic activation.
  - The first tab is selected by default.
  - ←/→ move between tabs and wrap around; Home/End jump to the first/last.
  - Only the selected tab has `tabindex="0"`.
  - Each tab panel has `role="tabpanel"`, is labelled by its tab, and is focusable when it contains no focusable elements.
  - Without JS, all categories render as stacked sections with h3 headings (progressive enhancement).
  - Below 640 the overflow cue is a fade on the edge that has more tabs. A tab focused with the keyboard scrolls into view.
- **Experience:**
  - `getExperience()`, newest first.
  - Each entry is an `<li>`. The toggle is a full-row `<button aria-expanded aria-controls>` whose accessible name includes employer, position and duration.
  - Collapsed by default. Expanding reveals highlights (a bulleted list) and tech chips.
  - The column header row is visual only (`aria-hidden`), because each entry's button text already contains the field values.
  - Without JS, entries render expanded.
  - Logos are decorative (`alt=""`); the employer is in the button text. An entry without a logo leaves the logo cell empty.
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
| About lead paragraph (≤ 400 chars, frontend-focused; the design text reads like an agency pitch) | in repo (`content/profile.ts`); **[check]** awaiting David's review (content.md) |
| Portrait photo + alt | provided |
| CV PDF | provided |
| Socials + email | provided |
| Skills per category, descriptions | in repo (`content/skills.ts`); **[check]** awaiting David's review (content.md) |
| Experience entries (Htec + any others), highlights, tech | in repo (`content/experience.ts`); **[check]** awaiting David's review (content.md) |
| Education: years, description | in repo (`content/education.ts`); **[check]** awaiting David's review (content.md) |
| Htec and VTŠ logos | provided (`public/images/logos/`; usage confirmed OK) |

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
