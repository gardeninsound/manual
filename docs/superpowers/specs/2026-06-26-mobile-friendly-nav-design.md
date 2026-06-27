# Mobile-friendly navigation + light polish (design)

**Date:** 2026-06-26
**Scope:** Make manual pages usable on phones by hiding the side navigation below a
breakpoint and relying on prev/next, with a slim home bar back to the contents.

---

## Problem

`src/layouts/ManualPage.astro` lays out a two-column grid: a `220px` Table of
Contents rail (`Toc.astro`) beside the article. At `≤800px` the grid collapses to
one column, so the **entire** Toc (masthead + every section heading + every page
link) stacks *above* the article and pushes the real content far down the page —
a poor phone experience.

The homepage (`/`, `src/pages/index.astro`) is already a full, grouped table of
contents, so it is the natural "menu" on small screens. Prev/next navigation
already exists in the article and is the intended way to move between pages.

## Goals

- Below the breakpoint, hide the side nav so the article is the first content.
- Keep one clear way back to the contents: a slim **home bar** linking to `/`.
- Keep moving between pages via the existing prev/next, with comfortable tap
  targets.
- Light polish: fix the homepage contents rows that crowd titles on narrow
  screens.

## Non-goals (YAGNI)

- No hamburger/disclosure menu or any JavaScript.
- No changes to the interactives (they already use responsive max-widths).
- No global type/spacing rework (type is already fluid via `--text-step-*`).
- No changes to the lab pages.

## Approach

Pure CSS plus one small markup addition. Reuse the existing `800px` breakpoint
(the same point where the grid already switches to one column) for every rule, so
behavior changes at a single, consistent width. All colors/fonts use existing CSS
custom properties.

Because this is CSS/markup only with no new logic, there are **no unit tests**
(consistent with the project's pure-logic-only test policy); it is verified in the
browser at mobile and desktop widths.

## Changes

### 1. `src/layouts/ManualPage.astro` — hide rail, add home bar

- Add a slim **home bar** element at the top of the layout (inside the
  `BaseLayout` slot, before `.page-grid`):
  ```astro
  <a class="mobile-home" href={base}>Manual for Public Propaganda</a>
  ```
  (`base` is the already-defined `import.meta.env.BASE_URL`.)
- Style it to be **hidden by default** (desktop) and shown only `≤800px`:
  - Default: `.mobile-home { display: none; }`
  - In the existing `@media (max-width: 800px)` block:
    - `.rail { display: none; }`
    - `.mobile-home { display: block; position: sticky; top: 0; z-index: 10;
      background: var(--ground); border-bottom: 1px solid var(--ink-2);
      padding: 0.75rem 1.5rem; font-family: var(--font-mono);
      font-size: var(--text-step--1); letter-spacing: 0.12em;
      text-transform: uppercase; color: var(--ink); text-decoration: none; }`
    - `.mobile-home:hover { color: var(--accent); }`
- Desktop is unchanged: `.rail` (with the Toc masthead as the home link) stays
  visible; `.mobile-home` stays hidden.

### 2. `src/layouts/ManualPage.astro` — prev/next tap targets on mobile

- In the `@media (max-width: 800px)` block, stack the two links vertically,
  full-width, with taller tap padding:
  ```css
  .prevnext { flex-direction: column; align-items: stretch; gap: 0.5rem; }
  .prevnext a { padding: 0.6rem 0; }
  .prevnext a:last-child { text-align: right; }
  ```
  (Prev stays top/left-aligned; next sits below, right-aligned. The empty
  `<span>` placeholders when there is no prev or next remain harmless.)

### 3. `src/pages/index.astro` — homepage contents on narrow screens

- The contents rows use `.ch { flex: 0 0 9rem; }` beside the title, which crowds
  titles on phones. Add an `@media (max-width: 800px)` block:
  ```css
  .contents a { flex-direction: column; gap: 0.2rem; padding: 1rem 0; }
  .ch { flex: none; }
  ```
  This stacks the chapter label above the title and gives rows a bit more
  vertical room / tap comfort. `index.astro` has no media query today; this adds
  the first one.

## Acceptance criteria

- At ≥801px: layout unchanged — Toc rail visible beside the article; no home bar.
- At ≤800px on a manual page: the Toc rail is gone; a slim sticky "Manual for
  Public Propaganda" bar sits at the top and links to `/`; the article is the
  first content; prev/next are stacked, full-width, easily tappable.
- At ≤800px on the homepage: contents rows stack chapter above title without
  crowding; rows are comfortable to tap.
- `npm run check` passes (0 errors); `npm run build` succeeds.
- Verified in-browser at a phone width (e.g. 375px) and a desktop width.

## Risks / notes

- **Sticky bar height:** kept to a single slim line so it doesn't eat much
  viewport. Content scrolls under it (opaque `--ground` background).
- **Breakpoint choice:** `800px` matches the existing grid switch, so tablets in
  the 800–1100px range keep the side rail as today; only true narrow screens lose
  it.
- **No way to a specific section without going home on mobile:** intended — the
  homepage is the contents, and prev/next walks the sequence. (A future
  enhancement could add an inline disclosure menu if desired.)
