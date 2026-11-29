# Design system

Source of truth: the Figma exports in `/design` (all 1440 px wide, desktop only) and `/design/tokens.md`.

**Source column legend**

- **EXACT**: copied from `design/tokens.md` (Figma variables).
- **ESTIMATED**: read off a PNG (pixel sample or measurement). The file and location are given. Confirm in Figma.
- **PROPOSED**: not in the design. Added to meet WCAG or to fill a missing state. The decision is referenced.

## Colors

Code names avoid clashes with Tailwind utilities (`text-text`). They become `--color-*` variables in Tailwind's `@theme`.

| Figma name | Code token | Value | Source | Where read | Usage |
|---|---|---|---|---|---|
| Base | `base` | `#171725` | EXACT | tokens.md; sampled on all PNGs as page bg | page background, active nav item bg |
| Background | `surface` | `#1E1E2E` | EXACT | tokens.md; Home.png sidebar (150,320), cards, footer | sidebar, cards, footer, tab bar, table |
| ButtonBg | `button` | `#1E1E2E` | EXACT | tokens.md; Home.png "View Projects" button | secondary button bg (same value as Background) |
| Gray | `field` | `#212131` | EXACT | tokens.md; Contact.png input (900,254) | input and textarea background |
| Border | `line` | `#2E2E44` | EXACT | tokens.md; Home.png sidebar edge, secondary button outline | decorative outlines only (cards, sidebar, secondary button) |
| Text | `muted` | ~~`#828895`~~ → **`#858B98`** | EXACT, modified | tokens.md; changed per D-19 | body and secondary text, placeholders, table dividers |
| Primary | `primary` | `#55F284` | EXACT | tokens.md; Home.png buttons, hero accent | primary buttons, accents, focus ring, active nav icon |
| — | `fg` | `#FFFFFF` | ESTIMATED | Home.png hero "Hi, im", headings, nav labels | headings, labels, chip text |
| — | `chip` | `#434360` | ESTIMATED | Home.png tag chip (700,945); badge (606–682,1178–1200) | tag chips and category badges |
| — | `status` | `#34C759` | ESTIMATED | Home.png status dot (89,82) | availability dot (only when available for work, D-35) |
| — | `tab-indicator` | `#AEAEB2` | ESTIMATED | AboutMe.png active tab underline (600,630) | active tab underline |
| — | `line-strong` | `#6B6B8A` | PROPOSED (D-20) | — | input/textarea borders; any component boundary that needs 3:1 |
| — | `danger` | `#FF7A7A` | PROPOSED | — | validation and error text, error border on invalid fields |
| — | `primary-hover` | `#7CF5A0` | PROPOSED | — | primary button hover/pressed |

### Contrast (WCAG 2.x, computed)

| Foreground | on Base `#171725` | on Background `#1E1E2E` | on Gray `#212131` | on Chip `#434360` |
|---|---|---|---|---|
| White `#FFFFFF` | 17.71 | 16.40 | 15.83 | 9.50 |
| Primary `#55F284` | 12.16 | 11.26 | 10.87 | 6.52 |
| Text original `#828895` | 4.98 | 4.61 | **4.45 ✗** | 2.67 ✗ |
| Text new `#858B98` | 5.18 | 4.80 | 4.63 | 2.78 ✗ (never use on chips) |
| Tab indicator `#AEAEB2` | 8.01 | 7.42 | 7.16 | — |
| Danger `#FF7A7A` | 7.01 | 6.50 | 6.27 | — |
| Base text on Primary btn | 12.16 | | | |
| Base text on Primary hover `#7CF5A0` | 13.01 | | | |

Non-text (WCAG 1.4.11, needs 3:1):

| Boundary | on Base | on Background | on Gray |
|---|---|---|---|
| Border `#2E2E44` | 1.34 ✗ | 1.24 ✗ | 1.20 ✗ |
| BorderInput `#6B6B8A` | 3.45 | 3.20 | 3.09 |
| Focus ring Primary | 12.16 | 11.26 | 10.87 |

Rules:

- `muted` text is never placed on `chip`. Chip text is always `fg`.
- `line` (Border) is decorative only. It is never the only cue that a control exists.
- Active nav item: the Base vs Background fill is only 1.08:1, so the active item **also** gets a Primary icon (D-22).

## Typography

Font: **Inter** (ESTIMATED from letterforms in all PNGs; tokens.md typography section is empty). Weights 400, 500, 600, 700.
Body line-height is set to 1.5 instead of the design's ~1.2 (D-23).

| Style | Desktop size / line-height / weight | < 640 px | Source | Where read | Used for |
|---|---|---|---|---|---|
| `display` | 64 / 74 / 700 (48 / 56 at 640–1023, PROPOSED) | 40 / 46 | ESTIMATED | Home.png hero, glyph bbox y 55–112, line pitch ~75 | hero h1 (two lines) |
| `h1` | 32 / 40 / 700 | 28 / 36 | ESTIMATED | Projects.png "Projects", Contact.png "Contact me", AboutMe.png "About me" (cap ≈ 22–23 px) | page titles |
| `h2` | 32 / 40 / 700 | 28 / 36 | ESTIMATED | Home.png "Latest Project" bbox h 30 incl. descender | section headings |
| `h3` | 20 / 28 / 700 | 20 / 28 | ESTIMATED | SingleProject.png "About the project" | sub-section headings |
| `h4` | 16 / 24 / 600 | same | ESTIMATED | SingleProject.png side card "Skills", "Contributors" | side card headings |
| `lead` | 20 / 24 / 600, `muted` | 18 / 26 | ESTIMATED | AboutMe.png intro paragraph, line pitch 24 | About intro |
| `subtitle` | 16 / 24 / 600, `muted` | same | ESTIMATED | Home.png hero subtitle; Projects/Contact subtitles | page and hero subtitles |
| `body` | 16 / 24 / 400, `muted` | same | ESTIMATED (line-height PROPOSED) | SingleProject.png body (design line pitch ~19) | paragraphs |
| `card-title` | 16 / 24 / 600, `fg` | same | ESTIMATED | Home.png "Esp32 Project", "Vue.js" | card titles |
| `small` | 14 / 20 / 400–600 | same | ESTIMATED | Home.png sidebar name/status, nav labels (cap ≈ 10 px), footer | nav, footer, meta text |
| `chip` | 13 / 16 / 600 | same | ESTIMATED | Home.png tag chips, badges | chips and badges |
| `button` | 16 / 24 / 600 | same | ESTIMATED | Home.png "About Me", "View Project" | button labels |

## Spacing, sizing, radius

All ESTIMATED from measurements at 1440 px unless noted.

| Token | Value | Where read |
|---|---|---|
| Sidebar width | 280 px | Home.png sidebar x 24–304 |
| Sidebar inset (top/left) | 24 px | Home.png |
| Collapsed rail width | 72 px | PROPOSED (D-16) |
| Main area | viewport minus sidebar; content centered in it | Home.png hero centered at x ≈ 872 = center of 304–1440 |
| Content width: narrow | 700 px | Home.png / Projects.png featured project card x 522–1222 |
| Content width: default | 900 px | AboutMe.png and SingleProject.png content x 422–1322 |
| Footer | full main area minus ~34 px each side, ~140 px tall | Home.png footer x 338–1405 |
| Section gap | 80 px (design shows ~62–147, normalized) | Home.png hero buttons → "Latest Project"; card → "Featured Skills" |
| Skills grid | 250 px cards, column gap 48, row gap 32 | Home.png / AboutMe.png |
| Projects grid | 348 px cards, column gap ~100, row gap ~24 | Projects.png |
| Card padding | 16 px | Home.png skill card, project card footer |
| Input | 340 × 56 px, padding-x 24 | Contact.png Name field |
| Textarea | 340 × 112 px min | Contact.png Message field |
| Button height | 38–40 px, padding-x 20 | Home.png primary button 134 × 38 |
| Radius: sidebar, cards, footer, tables | 16 px | Home.png, AboutMe.png |
| Radius: skill card | 20 px | Home.png |
| Radius: photo | 24 px | AboutMe.png photo 150 × 225 |
| Radius: textarea | 20 px | Contact.png |
| Radius: buttons, chips, inputs, tab bar | full (pill) | all PNGs |
| Shadows | none visible | all PNGs |

## Breakpoints

The design has only a 1440 px desktop layout. All smaller layouts are PROPOSED. They use Tailwind's default breakpoints.

| Name | Min width | What changes |
|---|---|---|
| (base) | 0 | top bar + drawer; single-column everything; display 40 px |
| `sm` | 640 | skills grid 2 columns; hero buttons side by side |
| `md` | 768 | projects grid 2 columns; experience as table; footer 3 columns; About intro beside photo |
| `lg` | 1024 | sidebar replaces top bar; collapse to rail available |
| `xl` | 1280 | skills grid 3 columns; project detail side card beside body |
| design | 1440 | reference layout |

Must reflow without horizontal scrolling down to **320 px** (SHELL-16).

## Motion (D-14)

| Token | Value |
|---|---|
| `duration-fast` | 150 ms (hover/color) |
| `duration-base` | 250 ms (sidebar collapse, drawer) |
| `duration-reveal` | 400 ms (scroll reveal) |
| `ease` | `cubic-bezier(0.2, 0, 0, 1)` |
| Reveal | opacity 0→1, translateY 12 px→0, once per element. Hidden only if entirely below the viewport on mount; revealed when its top edge is 15% into the viewport (`rootMargin: 0 0 -15% 0`) or when fully visible (D-43, D-46) |

With `prefers-reduced-motion: reduce`, all durations are 0 and reveal content is shown immediately.
Without JS, reveal content is visible: the hidden state is only set by `<Reveal>` after it mounts.
The hero, the first content above the fold, is never animated, so it doesn't delay LCP.

## Shared components

States not in the design are PROPOSED. Every interactive component has a `:focus-visible` style.

### Focus ring (PROPOSED)

`outline: 2px solid primary; outline-offset: 2px`, on `:focus-visible` only. On pill elements, the outline follows the
radius. It is never removed without a replacement.

### Skip link (PROPOSED)

The first focusable element on every page: "Skip to content", visually hidden until focused, then shown top-left as a primary button.

### Sidebar (≥ 1024 px)

- Card: `surface` bg, 1 px `line` border, radius 16, width 280, sticky at top 24 / left 24.
- Header: 40 px round avatar, name (`small` 600 `fg`), status row (8 px `status` dot, decorative, only when available for work, + status text such as "Currently at HTEC" `small` `muted`),
  and the collapse button (32 px circle, `base` bg, arrow icon `muted`).
- Nav items: icon (20 px) + label (`small` 600 `fg`), 48 px tall, radius 12, padding-x 16.
  - default: transparent
  - hover: `field` bg
  - active (current page): `base` bg + icon in `primary` + `aria-current="page"` (D-22)
  - focus: focus ring
- Collapsed rail (D-16): width 72, avatar only, status dot overlaid on avatar, icons centered, labels visually hidden
  (still the accessible name), tooltip with the label on hover/focus. The collapse arrow rotates 180°.

### Top bar + drawer (< 1024 px, D-15)

- Top bar: `surface` bg, bottom `line` border, height 64, sticky. Avatar, name, status, and a menu button (44 × 44 hit area) on the right.
- Drawer: modal `<dialog>` from the left, width min(320 px, 85vw), containing the sidebar card content plus a close button.
  Backdrop `base` at 70% opacity. Focus is trapped while open, Esc closes it, and focus returns to the menu button.

### Footer

`surface` card, radius 16. Three columns ≥ 768, each centered (stacked below):

1. Name (`fg`) + role "Junior Frontend Developer" (`muted`)
2. "Find me on" (`fg`) + links GitHub, LinkedIn, Telegram, Email (`muted`, underline on hover/focus)
3. "Built using" (`fg`) + "Next.js, TypeScript & Tailwind CSS" (`muted`)

### Buttons

Both are pills with an optional 16 px leading icon (decorative) and a `button` text style. Minimum target 44 px tall on touch (< 1024).

| Variant | Default | Hover | Pressed | Disabled | Source |
|---|---|---|---|---|---|
| Primary | `primary` bg, `base` text | `primary-hover` bg | `primary-hover` bg, translateY 1px | 60% opacity, `cursor: not-allowed` | default ESTIMATED (Home.png); rest PROPOSED |
| Secondary | `button` bg, 1 px `line` border, `fg` text | `field` bg, `line-strong` border | same as hover | 60% opacity | default ESTIMATED; rest PROPOSED |

A button that navigates is an `<a>` styled as a button. Only actions are `<button>`.

### Tag chip / category badge

`chip` bg, `fg` text, `chip` text style, pill, padding 4 × 10, optional 12 px skill icon. The 12 px icon is the tag skill's icon (same rule as the skill card). Non-interactive. (ESTIMATED: Home.png, SingleProject.png.)

### Project card (large, "featured")

`surface` bg, 1 px `line` border, radius 16. Cover image 16:9 on top (`object-fit: cover`). Footer row: title (`card-title`)
+ up to 3 chips (Home only) + summary (`subtitle`), with the "View Project" primary button stacked below the summary (full width < 640),
to the right of the summary from 768 (home.md). (ESTIMATED: Home.png, Projects.png.)

PROPOSED: the implementation lays the footer out as a title row, then a chips row, then summary + button, with the button aligned to the
summary's bottom. This differs from design/Home.png, which puts the chips beside the title.

### Project card (grid)

Same surface. Cover 16:10, title, summary, first tag chip at bottom-right. The **whole card is one link**: the title link is
stretched over the card, and the chip is not separately focusable. Hover: border `line-strong`, translateY −2 px (reduced-motion: none).
Focus: the title link keeps the standard focus ring; the card also gets the hover border and lift (`:has(a:focus-visible)`). Footer: title
over summary on the left, chip bottom-right. Grid: max 796 px (2 × 348 + 100), column gap 100 px from 768 (PROPOSED below 1440), row gap 24.
(ESTIMATED: Projects.png.)

### Skill card

`surface` bg, radius 20, padding 16. 56 px icon tile (radius 12, 1 px `line` border) top-left, category badge top-right,
name (`card-title`), one-line description (`small` `muted`). Icon 32 px in `fg`: the Simple Icons logo, the local `.svg`, or the generic icon Font Awesome `faCode` (PROPOSED) when the skill has no `icon`. Decorative. Non-interactive. (ESTIMATED: Home.png, AboutMe.png.)

### Tabs (About → My Skills)

Pill tab bar, `surface` bg. Tabs use `button` text style in `fg`. The active tab has a 2 px `tab-indicator` underline (ESTIMATED: AboutMe.png).
Hover: `field` bg. WAI-ARIA tabs pattern with automatic activation (ABOUT-05/06).

### Disclosure row (About → Experience)

At ≥ 768 it looks like the design's table row, with columns Logo / Employer / Duration / Position / chevron and 1 px `muted` dividers
(ESTIMATED: AboutMe.png). At < 768 it is a stacked card. The toggle is a full-row `<button>` with `aria-expanded`. The chevron rotates 180° when open.

### Text input / textarea

`field` bg, **1 px `line-strong` border** (D-20), pill radius (textarea 20), `fg` input text, `muted` placeholder, **visible `<label>` above** (D-21,
`small` 600 `fg`). Focus: focus ring. Invalid: `danger` border + error text below (`small` `danger`), with an error icon so color isn't the only cue.

### Social link

Icon (24 px) above a text label (`small` `muted`). The label is the accessible name. (ESTIMATED: AboutMe.png "Contact Me" row.)

### Side card (project detail)

`surface` bg, radius 16, padding 16, no border. Headings use the `h4` style. Skills are chips with icons. Contributor names are `muted`
and underlined when linked. (ESTIMATED: SingleProject.png.)

### Prose (MDX body)

`body` paragraphs and `h3` headings. Lists have `muted` markers. Links are `fg` and underlined (hover `primary`). Inline code is `fg` on `field`.
Code blocks sit on `field` with a `line` border, radius 16, and scroll horizontally.

### Section heading

`h2` centered (Home, Projects, About sections) or left-aligned (project detail "About the project" uses `h3` size as an `h2` element).

## ESTIMATED values (accepted by David on 2026-11-28; correct here if Figma differs)

1. `fg` #FFFFFF: headings, labels.
2. `chip` #434360: chips and badges.
3. `status` #34C759: status dot.
4. `tab-indicator` #AEAEB2: active tab underline.
5. Font family Inter, and every size, weight and line-height in the Typography table.
6. Body line-height (design ~1.2; spec uses 1.5, D-23).
7. Sidebar 280 px width and 24 px inset.
8. Content widths 700 / 900 px; footer side inset ~34 px.
9. Section gap (normalized to 80 px; the design varies 62–147 px).
10. Grid sizes and gaps: skills 250 px / 48 / 32; projects 348 px / ~100 / ~24.
11. Card padding 16 px; input 340 × 56; textarea 340 × 112; button height 38–40 / padding 20.
12. Radii: 16 (cards, sidebar, footer), 20 (skill card, textarea), 24 (photo), 12 (nav items, icon tile).
13. Icon set (looks like Font Awesome Free solid) and icon sizes.

PROPOSED values that also need review: `line-strong`, `danger`, `primary-hover`, the new `muted` value, the focus ring, the collapsed
rail, the top bar and drawer, every hover/pressed/disabled state, and all layouts below 1440 px.
