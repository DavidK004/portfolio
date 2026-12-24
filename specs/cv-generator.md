# CV generator (`/cv/david-katrinka-cv.pdf`) — DRAFT

> **Status: DRAFT, not final, not scheduled.** These are notes so the idea isn't lost. They are not
> requirements. This file isn't in the recommended spec order. Nothing here gets built until the draft is
> turned into a real spec: decisions recorded in `decisions.md`, open questions answered, and acceptance
> criteria written.
>
> Collected from a conversation with David on 2026-12-01.

## Intent

Generate the CV PDF from the same content the site renders (`content/profile.ts`, `experience.ts`,
`education.ts`, `skills.ts`), so the CV and the site can't drift apart. A change merged to `main`
updates both, and nobody edits a CV by hand again. This would also clear the "interim CV" item:
content.md → Content needed currently expects David to supply a final PDF before launch.

## Leaning towards (not decided)

### Approach A: render in the build with `@react-pdf/renderer` (preferred)

- **Route:** a static route handler at the existing URL `/cv/david-katrinka-cv.pdf`. It builds the PDF
  during `next build` and serves it as a prerendered file, so it stays static (`ensureStatic = "navigation"`).
- **Layout:** react-pdf's own primitives (`<Document>`, `<Page>`, `<View>`, `<Text>`), styled with a flexbox
  subset of CSS, embedding the self-hosted Inter font files.
- **Why:**
  - No browser runs anywhere, in CI or in the Coolify Docker build.
  - No binary file is committed, and the PDF is current by construction.
  - The text is real and selectable, so applicant-tracking systems can parse it.
  - The library is server-only, so none of it ships to visitors.
- **Cost:** the PDF layout is code separate from the website's layout. That's acceptable, since a CV should
  look like a CV.
- **Gotcha:** `public/cv/david-katrinka-cv.pdf` must be deleted when the route lands. Next refuses a public
  file and a route at the same path.

### Alternatives considered

- **B. Print a `/cv` HTML page with Playwright's headless Chrome.**
  - Pro: one design source (HTML plus print CSS) for both the page and the PDF.
  - Con: Chrome would have to run in the Coolify Docker build, because Coolify builds from the repo, not from
    CI output. That's a large download, slow VPS builds, and `node:24-slim` lacks the system libraries.
- **C. Generate locally with a `pnpm cv:pdf` script and commit the PDF.**
  - Pro: the simplest pipeline.
  - Con: a manual step that's easy to forget. A CI "is it stale?" check is awkward, because PDFs embed
    timestamps and need deterministic metadata or a content hash. This is the most fragile option.

### Content and layout

- **Probably one page.** Lead with the Junior Frontend Developer (React/TypeScript) headline (D-01). Show
  ESP32, Django and Vue as range, never as the headline.
- **Sections, likely:** header (name, role, email, links), short profile, experience (newest first, with
  highlights and tech), education, skills grouped by category, and maybe selected projects.
- **Data reads only through `src/lib/content`** (CONTENT-12). The PDF route is another page as far as the
  data layer is concerned.
- **New content fields** a CV usually has and the site doesn't: spoken languages, location, maybe a phone
  number. David fills these in. Nothing is invented; missing values go in a "Content needed" table.
- **Links in the PDF** are real, clickable `https` and `mailto:` links.

### Testing ideas

- Unit-test the data shaping: what goes on the CV, ordering, and which skills appear.
- E2E or build check:
  - The URL returns 200 with `content-type: application/pdf` (ABOUT-02 already asserts this).
  - The PDF's text contains the profile name, the current role and each employer. Extract the text with a
    PDF text library in the test.
- Optionally assert one page, and check that the PDF is tagged/accessible if react-pdf supports it well
  enough. Investigate.

## Open questions

- Is the PDF enough, or should there also be an HTML `/cv` page (print-friendly)? With approach A that's a
  separate, optional addition.
- One page or two? Does "selected projects" make the cut?
- Phone number on a public PDF, or leave it off (the email is already public, D-24)?
- Photo on the CV, or not? Norms vary by country and by company.
- English only, or a Serbian version too (ties into D-10)?
- Does the `cv-open` Umami event stay on the "View CV" link (yes, probably)?

## Affects when it lands

- about.md: ABOUT-02 keeps passing at the same URL, and the Content needed "CV PDF" row changes from
  "provided" to "generated".
- content.md: the `public/cv/…` row and the "interim CV" note go away. New profile fields would need schema
  and validation criteria.
- overview.md: the routes table changes `/cv/david-katrinka-cv.pdf` from "static file in `public/`" to a
  generated static route.
