# App shell: navigation, footer, global behavior

Applies to every page. Design: sidebar and footer on all PNGs. Components: design-system.md → Sidebar, Top bar + drawer, Footer, Focus ring, Skip link.
Decisions: D-14, D-15, D-16, D-22, D-41, D-42.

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
  `aria-current="page"`, `base` bg and Primary icon. `/projects/<slug>` of a **known** project marks Projects. Every other path, including the 404 for an unknown slug, marks none.
- **Sidebar collapse (≥ 1024):** the arrow button toggles a 72 px rail. The state persists in `localStorage` (`sidebar-collapsed`).
  An inline `<head>` script sets `data-js` on `<html>`, and sets `data-sidebar="collapsed"` when `localStorage["sidebar-collapsed"] === "true"`,
  before first paint. Without JS the collapse button is hidden. The main content re-centers. In rail mode the tooltip is the nav label itself,
  shown on hover/focus; Esc hides it (WCAG 1.4.13).
- **Drawer (< 1024):** a native `<dialog id="site-drawer">` labelled "Menu", opened by `command="show-modal"` on the menu button, so it opens
  without JS in supporting browsers. It has `closedby="any"` plus script fallbacks. The close button is named "Close menu". DOM order is
  profile header → nav → close button (the close button is positioned top-right), so initial focus lands on the first link. Focus is trapped
  inside. Esc, the close button, a backdrop click, or choosing a link closes it, and focus returns to the menu button. The scroll lock is CSS
  (`html:has(#site-drawer[open])`). The drawer closes when the viewport reaches 1024 px.
- **Avatar:** decorative in the shell (`alt=""`), because the name is next to it.
- **Status:** the line under the name shows `profile.status.text` (now "Currently at HTEC"). The green dot appears only when
  `status.availableForWork` is true, and is `aria-hidden` (D-35).
- **External links** (socials, project live/repo) open in a new tab with `rel="noopener noreferrer"` and a visually hidden "(opens in new tab)".
  `mailto:` links don't open a new tab.
- **Scroll reveal:** sections below the hero fade and rise once. A section inside or above the viewport when the page loads is never hidden. Otherwise it reveals when its top edge is 15% into the viewport (`rootMargin: 0 0 -15% 0`), or when it's fully visible, whichever comes first (design-system.md → Motion, D-43, D-46). No JS or reduced motion means no hidden state.
- **Page titles:** `<Page> · David Katrinka`; Home is `David Katrinka · Junior Frontend Developer`.

## Responsive rules

| Width | Navigation | Footer |
|---|---|---|
| < 768 | top bar + drawer | stacked, centered |
| 768–1023 | top bar + drawer | 3 columns |
| ≥ 1024 | sidebar (expandable/collapsible) | 3 columns |

## Content needed

Name, role, status, avatar, socials, and email (content.md → Profile). Footer "Built using": "Next.js, TypeScript & Tailwind CSS".

| UI string | Text | Where |
|---|---|---|
| Drawer label | "Menu" | accessible name of `<dialog id="site-drawer">` |
| Drawer close button | "Close menu" | accessible name of the drawer close button |

## Testing scope

"Every page" in e2e means the entries of `SHELL_PAGES` in `tests/e2e/support/pages.ts`. The shell lands before the pages, so the list starts with `/`.
Each page spec adds its entry when it lands (not-found.md adds the 404 URLs). Criteria are ticked when they pass on every registered page,
and they keep running as pages are added (D-41).
Verified on `/` on 2026-11-29; re-run as pages register.

## Acceptance criteria

All (e2e) unless marked otherwise. "Every page" is defined in Testing scope above (the `SHELL_PAGES` registry); the full set will be `/`, `/projects`, `/projects/portfolio`, `/about`, `/contact` and the 404 URLs.

- [x] **SHELL-01** Every page has `lang="en"`, exactly one `main`, one `nav` named "Main", one `contentinfo` footer, and exactly one `h1`. Below 1024 px with the drawer closed there is no nav landmark by design (the nav lives in the closed dialog, D-42), so "one nav named Main" is checked at ≥ 1024 px and with the drawer open.
- [x] **SHELL-02** On every page the first Tab press focuses a visible "Skip to content" link; activating it moves focus to `#main-content`.
- [x] **SHELL-03** At 1440 × 900 the sidebar shows the avatar, "David Katrinka", and links "Home", "Projects", "About me", "Contact" in that order with hrefs `/`, `/projects`, `/about`, `/contact`.
- [x] **SHELL-04** On each registered page exactly one nav link has `aria-current="page"`: Home on `/`, Projects on `/projects` and `/projects/portfolio`, About me on `/about`, Contact on `/contact`; none on the 404 page.
- [x] **SHELL-05** At ≥ 1024 the collapse button has the accessible name "Collapse sidebar" with `aria-expanded="true"`; after activation it is named "Expand sidebar" with `aria-expanded="false"`, the sidebar is 72 px wide, and each nav link still has its label as its accessible name.
- [x] **SHELL-06** After collapsing and reloading, the sidebar is collapsed at `DOMContentLoaded` (the state attribute is already on `<html>` before hydration).
- [x] **SHELL-07** In the collapsed rail, hovering or focusing a nav link shows a tooltip with its label.
- [x] **SHELL-08** At 390 × 844 the sidebar isn't visible; the top bar shows the name and a button named "Open menu" with `aria-expanded="false"` and `aria-controls` pointing to the drawer.
- [x] **SHELL-09** Activating "Open menu" opens a modal dialog containing the 4 nav links; focus moves to the first link; repeated Tab presses stay inside the dialog.
- [x] **SHELL-10** Esc, the close button and a backdrop click each close the drawer and return focus to "Open menu"; activating a nav link navigates and closes the drawer.
- [x] **SHELL-11** While the drawer is open, the document doesn't scroll on wheel or touch input.
- [x] **SHELL-12** The footer shows "David Katrinka", "Junior Frontend Developer", "Find me on" with links GitHub, LinkedIn, Telegram (https URLs from profile) and Email (`mailto:` profile email), and "Built using" "Next.js, TypeScript & Tailwind CSS".
- [x] **SHELL-13** Every external `https` link has `target="_blank"`, `rel` containing `noopener` and `noreferrer`, and accessible text ending in "(opens in new tab)"; `mailto:` links have no `target`.
- [x] **SHELL-14** Tabbing through every page, each focused element has a visible outline (computed `outline-style` isn't `none`, and the color is Primary `#55F284`).
- [x] **SHELL-15** With `prefers-reduced-motion: reduce` emulated, no element has a computed `transition-duration` or `animation-duration` above 0.01 s, and all reveal sections are fully visible without scrolling them into view.
- [x] **SHELL-16** At 320 × 640, no page scrolls horizontally (`scrollWidth ≤ clientWidth` on `<html>`).
- [x] **SHELL-17** With the WCAG 1.4.12 text-spacing bookmarklet styles injected, no text in nav, footer or main is clipped (no element with `overflow: hidden` has `scrollHeight > clientHeight`).
- [x] **SHELL-18** Each page's `<title>` matches the pattern above and is unique across pages.
- [x] **SHELL-19** (unit, component render) The status line shows `status.text`; the dot renders only when `status.availableForWork` is true (fixtures for both values).
- [x] **SHELL-20** With JavaScript disabled, every page's content is visible (no reveal section has opacity 0) and all nav links work.
- [x] **SHELL-21** Interactive targets in the top bar and drawer are at least 44 × 44 CSS px; elsewhere at least 24 × 24 (WCAG 2.5.8). Inline links in body text (`[data-prose]`, computed `display: inline`) are exempt (WCAG 2.5.8 inline exception).
- [x] **SHELL-22** A reveal section that is inside or above the viewport on load is never hidden (its `data-reveal` never becomes `hidden`), and a reveal section that starts below the viewport but can't scroll up to the trigger line (the last section of a short page on a tall viewport) is shown once it's fully visible. (unit + e2e)
