# Not found (404)

Not in the design. Proposed layout follows the Contact page's centered style. Decisions: D-28, D-53.

## Layout

```
                    404                   ← decorative, display size, Primary, aria-hidden
             Page not found (h1)
   The page you're looking for doesn't exist or has moved.   ← subtitle
        [🏠 Back to Home]  [📁 View Projects]   ← primary → /, secondary → /projects
                    footer
```

Inside the normal shell (sidebar/top bar and footer). No nav item is marked current.

Sizes:

- `PageContent` > `div.flex.flex-col.items-center.gap-6` > "404" → `PageHeader` (title, subtitle) → button row.
- "404": `text-primary font-bold` with the hero's display sizes, 40/46 px below 640, 48/56 at 640–1023, 64/74 from 1024. Shared as `DISPLAY_SIZE_CLASS_NAME` in `src/components/section-heading.tsx`, also used by `HomeHero`.
- Button row: `flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:justify-center`. Each button is `w-full sm:w-auto`.

## Behavior

- Rendered by `app/not-found.tsx` for unknown routes and unknown project slugs, with HTTP status 404.
- `<meta name="robots" content="noindex">` always, regardless of `ALLOW_INDEXING`.
- Title: "Page not found · David Katrinka". Robots and title per D-53.
- Add `/this-page-does-not-exist` and `/projects/does-not-exist` to `SHELL_PAGES` with `currentNav: null`.
- Replaces Next's built-in 404, whose inline `<style>` sets `body{color:#000;background:#fff}` (and white on black in dark mode).
  Seen 2026-11-29 on the deployed site: after a client-side navigation home → 404 → back, home kept that body styling (white text,
  black background). The custom page must not ship global `body` styles. Add an e2e regression test: load a 404 URL, follow
  "Back to Home" (client-side), go back and forward, and assert `body`'s computed `background-color` and `color` equal those of a
  fresh load of `/`. Every nav item exists now (D-41), so no nav link leads to a 404.

## Responsive rules

Buttons stack full-width below 640 px. Display "404" scales like the hero (40 → 64 px).

## Content needed

None beyond the UI strings above (you may reword them).

## Acceptance criteria

All (e2e) unless marked otherwise.

- [ ] **NF-01** `GET /this-page-does-not-exist` returns HTTP 404 and renders `h1` "Page not found".
- [ ] **NF-02** The page contains links "Back to Home" → `/` and "View Projects" → `/projects`, plus the normal nav and footer.
- [ ] **NF-03** `<title>` is "Page not found · David Katrinka", and a robots `noindex` meta tag is present even when `ALLOW_INDEXING=true`.
- [ ] **NF-04** The decorative "404" is hidden from assistive technology (`aria-hidden="true"`).
- [ ] **NF-05** axe reports no A/AA violations at 1440 × 900 and 390 × 844.
- [ ] **NF-06** (ci) Lighthouse ≥ 95 for Performance, Accessibility and Best Practices, mobile and desktop (SEO exempt, D-28).
- [ ] **NF-07** After loading a 404 URL, following "Back to Home", then going back and forward, body's computed background-color and color equal those of a fresh load of /, and no 404 response contains an inline body style rule.
