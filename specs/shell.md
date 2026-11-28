# App shell: navigation, footer, global behavior

Applies to every page. Design: sidebar and footer on all PNGs. Components: design-system.md → Sidebar, Top bar + drawer, Footer, Focus ring, Skip link.
Decisions: D-14, D-15, D-16, D-22.

## Layout

```
≥ 1024 px                                          < 1024 px
┌────────┬─────────────────────────────────┐       ┌──────────────────────────┐
│Sidebar │  <main> (content centered in     │       │ (o) David Katrinka    ☰  │ top bar (sticky)
│ 280px  │   the remaining width)           │       │     Currently at HTEC    │
│ sticky │                                  │       ├──────────────────────────┤
│        │                                  │       │ <main>                   │
│        │  ┌────────── footer ──────────┐  │       │                          │
│        │  └────────────────────────────┘  │       │ footer (stacked)         │
└────────┴─────────────────────────────────┘       └──────────────────────────┘
collapsed: 72 px icon rail
```

Landmarks: skip link → `<nav aria-label="Main">` (inside the sidebar or drawer) → `<main id="main-content">` → `<footer>`.
`<html lang="en">`. Exactly one `<h1>` per page.

## Behavior

- **Nav items:** Home `/`, Projects `/projects`, About me `/about`, Contact `/contact`, in that order. Current item:
  `aria-current="page"`, `base` bg and Primary icon. `/projects/<slug>` marks Projects as current.
- **Sidebar collapse (≥ 1024):** the arrow button toggles a 72 px rail. The state persists in `localStorage` (`sidebar-collapsed`) and is applied
  by an inline script before first paint. The main content re-centers. Tooltips show labels in rail mode.
- **Drawer (< 1024):** the menu button opens a modal `<dialog>`. Focus goes to the first nav link and is trapped inside. Esc, the close button,
  a backdrop click, or choosing a link closes it, and focus returns to the menu button. Background scroll is locked while it is open.
- **Status:** the line under the name shows `profile.status.text` (now "Currently at HTEC"). The green dot appears only when
  `status.availableForWork` is true, and is `aria-hidden` (D-35).
- **External links** (socials, project live/repo) open in a new tab with `rel="noopener noreferrer"` and a visually hidden "(opens in new tab)".
  `mailto:` links don't open a new tab.
- **Scroll reveal:** sections below the hero fade and rise once when 15% visible (design-system.md → Motion). No JS or reduced motion means no hidden state.
- **Page titles:** `<Page> · David Katrinka`; Home is `David Katrinka · Junior Frontend Developer`.

## Responsive rules

| Width | Navigation | Footer |
|---|---|---|
| < 768 | top bar + drawer | stacked, centered |
| 768–1023 | top bar + drawer | 3 columns |
| ≥ 1024 | sidebar (expandable/collapsible) | 3 columns |

## Content needed

Name, role, status, avatar, socials, and email (content.md → Profile). Footer "Built using": "Next.js, TypeScript & Tailwind CSS".

## Acceptance criteria

All (e2e) unless marked otherwise. "Every page" means `/`, `/projects`, `/projects/portfolio`, `/about`, `/contact`, and a 404 URL.

- [ ] **SHELL-01** Every page has `lang="en"`, exactly one `main`, one `nav` named "Main", one `contentinfo` footer, and exactly one `h1`.
- [ ] **SHELL-02** On every page the first Tab press focuses a visible "Skip to content" link; activating it moves focus to `#main-content`.
- [ ] **SHELL-03** At 1440 × 900 the sidebar shows the avatar, "David Katrinka", and links "Home", "Projects", "About me", "Contact" in that order with hrefs `/`, `/projects`, `/about`, `/contact`.
- [ ] **SHELL-04** On each route exactly one nav link has `aria-current="page"`: Home on `/`, Projects on `/projects` and `/projects/portfolio`, About me on `/about`, Contact on `/contact`; none on the 404 page.
- [ ] **SHELL-05** At ≥ 1024 the collapse button has the accessible name "Collapse sidebar" with `aria-expanded="true"`; after activation it is named "Expand sidebar" with `aria-expanded="false"`, the sidebar is 72 px wide, and each nav link still has its label as its accessible name.
- [ ] **SHELL-06** After collapsing and reloading, the sidebar is collapsed at `DOMContentLoaded` (the state attribute is already on `<html>` before hydration).
- [ ] **SHELL-07** In the collapsed rail, hovering or focusing a nav link shows a tooltip with its label.
- [ ] **SHELL-08** At 390 × 844 the sidebar isn't visible; the top bar shows the name and a button named "Open menu" with `aria-expanded="false"` and `aria-controls` pointing to the drawer.
- [ ] **SHELL-09** Activating "Open menu" opens a modal dialog containing the 4 nav links; focus moves to the first link; repeated Tab presses stay inside the dialog.
- [ ] **SHELL-10** Esc, the close button and a backdrop click each close the drawer and return focus to "Open menu"; activating a nav link navigates and closes the drawer.
- [ ] **SHELL-11** While the drawer is open, the document doesn't scroll on wheel or touch input.
- [ ] **SHELL-12** The footer shows "David Katrinka", "Junior Frontend Developer", "Find me on" with links GitHub, LinkedIn, Telegram (https URLs from profile) and Email (`mailto:` profile email), and "Built using" "Next.js, TypeScript & Tailwind CSS".
- [ ] **SHELL-13** Every external `https` link has `target="_blank"`, `rel` containing `noopener` and `noreferrer`, and accessible text ending in "(opens in new tab)"; `mailto:` links have no `target`.
- [ ] **SHELL-14** Tabbing through every page, each focused element has a visible outline (computed `outline-style` isn't `none`, and the color is Primary `#55F284`).
- [ ] **SHELL-15** With `prefers-reduced-motion: reduce` emulated, no element has a computed `transition-duration` or `animation-duration` above 0.01 s, and all reveal sections are fully visible without scrolling them into view.
- [ ] **SHELL-16** At 320 × 640, no page scrolls horizontally (`scrollWidth ≤ clientWidth` on `<html>`).
- [ ] **SHELL-17** With the WCAG 1.4.12 text-spacing bookmarklet styles injected, no text in nav, footer or main is clipped (no element with `overflow: hidden` has `scrollHeight > clientHeight`).
- [ ] **SHELL-18** Each page's `<title>` matches the pattern above and is unique across pages.
- [ ] **SHELL-19** (unit, component render) The status line shows `status.text`; the dot renders only when `status.availableForWork` is true (fixtures for both values).
- [ ] **SHELL-20** With JavaScript disabled, every page's content is visible (no reveal section has opacity 0) and all nav links work.
- [ ] **SHELL-21** Interactive targets in the top bar and drawer are at least 44 × 44 CSS px; elsewhere at least 24 × 24 (WCAG 2.5.8).
