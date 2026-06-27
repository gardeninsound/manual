# Mobile-friendly Navigation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Below 800px, hide the side Table-of-Contents on manual pages and replace it with a slim sticky home bar (the homepage is the full contents), make prev/next comfortably tappable, and stop the homepage contents rows from crowding titles on narrow screens.

**Architecture:** Pure CSS plus one small markup addition. No JavaScript. Reuse the existing `800px` breakpoint where `ManualPage`'s grid already collapses to one column, so behavior changes at one consistent width. Two files change independently: `src/layouts/ManualPage.astro` and `src/pages/index.astro`.

**Tech Stack:** Astro 5, scoped component `<style>`, CSS media queries, existing theme CSS custom properties.

## Global Constraints

- **Theme rule:** never hardcode color or font. Use existing CSS custom properties only (`--ground`, `--ink`, `--ink-2`, `--accent`, `--font-mono`, `--text-step-*`).
- **No JavaScript** — CSS + markup only.
- **No unit tests** — this is CSS/markup only; there is no pure logic to test (consistent with the project's pure-logic-only test policy). Verify with `npm run check`, `npm run build`, and the browser at a phone width (~375px) and a desktop width.
- **Breakpoint:** `800px` for every rule (matches the existing grid switch in `ManualPage.astro`).
- **Commit trailer:** every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
  ```
- Commands: `npm run check`, `npm run build`, `npm run dev` (serves at `http://localhost:4321/bearisland-manual/`).

---

### Task 1: Mobile nav on manual pages (`ManualPage.astro`)

**Files:**
- Modify: `src/layouts/ManualPage.astro`

**Interfaces:**
- Consumes: the already-defined `base` (`const base = import.meta.env.BASE_URL;`) in the component frontmatter; the existing `.rail`, `.page-grid`, and `.prevnext` classes and the existing `@media (max-width: 800px)` block.
- Produces: a `.mobile-home` home-bar link, hidden ≥801px and shown ≤800px; `.rail` hidden ≤800px; stacked `.prevnext` ≤800px.

- [ ] **Step 1: Add the home-bar markup**

In `src/layouts/ManualPage.astro`, find:
```astro
<BaseLayout title={`${title} · Manual for Public Propaganda`} description={summary}>
  <div class="page-grid">
```
Replace with:
```astro
<BaseLayout title={`${title} · Manual for Public Propaganda`} description={summary}>
  <a class="mobile-home" href={base}>Manual for Public Propaganda</a>
  <div class="page-grid">
```

- [ ] **Step 2: Add the default + mobile styles**

In the same file's `<style>` block, find the existing media query:
```css
  @media (max-width: 800px) {
    .page-grid { grid-template-columns: 1fr; gap: 1.5rem; }
  }
```
Replace it with:
```css
  .mobile-home { display: none; }
  @media (max-width: 800px) {
    .page-grid { grid-template-columns: 1fr; gap: 1.5rem; }
    .rail { display: none; }
    .mobile-home {
      display: block;
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--ground);
      border-bottom: 1px solid var(--ink-2);
      padding: 0.75rem 1.5rem;
      font-family: var(--font-mono);
      font-size: var(--text-step--1);
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--ink);
      text-decoration: none;
    }
    .mobile-home:hover { color: var(--accent); }
    .prevnext { flex-direction: column; align-items: stretch; gap: 0.5rem; }
    .prevnext a { padding: 0.6rem 0; }
    .prevnext a:last-child { text-align: right; }
  }
```

- [ ] **Step 3: Verify types/build**

Run: `npm run check`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/layouts/ManualPage.astro
git commit -m "feat(mobile): hide side nav below 800px, add sticky home bar + tappable prev/next

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: Homepage contents on narrow screens (`index.astro`)

**Files:**
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: the existing `.contents a` and `.ch` classes in `index.astro`'s `<style>` (no media query exists there today).
- Produces: a `@media (max-width: 800px)` block that stacks the chapter label above the title.

- [ ] **Step 1: Add the narrow-screen styles**

In `src/pages/index.astro`, find the end of the `<style>` block:
```css
  .soon {
    display: inline-block;
    margin-left: 0.5rem;
    color: var(--ink-2);
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    white-space: nowrap;
    vertical-align: 0.15em;
  }
</style>
```
Replace with:
```css
  .soon {
    display: inline-block;
    margin-left: 0.5rem;
    color: var(--ink-2);
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    white-space: nowrap;
    vertical-align: 0.15em;
  }
  @media (max-width: 800px) {
    .contents a { flex-direction: column; gap: 0.2rem; padding: 1rem 0; }
    .ch { flex: none; }
  }
</style>
```

- [ ] **Step 2: Verify types/build**

Run: `npm run check`
Expected: 0 errors.

Run: `npm run build`
Expected: build completes (24 pages).

- [ ] **Step 3: Manually verify in the browser**

Start the dev server:
```bash
npm run dev
```
Resize the browser (or use device emulation) to a phone width (~375px) and confirm:
- A manual page (e.g. `/bearisland-manual/01-mandate/`): no side nav list; a slim sticky "Manual for Public Propaganda" bar at the very top that links to the homepage; the article is the first content; prev/next are stacked full-width and easy to tap.
- The homepage (`/bearisland-manual/`): each contents row shows the chapter label stacked above the title (no crowding); rows are comfortable to tap.
- At a desktop width (~1200px): unchanged — side rail visible beside the article, no home bar.

Stop the dev server when done.

- [ ] **Step 4: Commit**

```bash
git add src/pages/index.astro
git commit -m "feat(mobile): stack homepage chapter/title on narrow screens

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review

**Spec coverage:**
- Hide side nav below breakpoint → Task 1 (`.rail { display: none }`). ✓
- Slim sticky home bar linking to `/` → Task 1 (`.mobile-home`). ✓
- Prev/next comfortable tap targets → Task 1 (stacked `.prevnext`, padding). ✓
- Homepage chapter/title stacking on narrow → Task 2. ✓
- Desktop unchanged → Task 1 (defaults outside the media query; `.mobile-home` hidden by default). ✓
- 800px breakpoint, tokens only, no JS, no unit tests → Global Constraints + both tasks. ✓

**Placeholder scan:** No TBD/TODO; all code shown in full. ✓

**Type consistency:** `base` is already defined in `ManualPage.astro`. Class names (`.mobile-home`, `.rail`, `.page-grid`, `.prevnext`, `.contents a`, `.ch`) match the existing files exactly. Breakpoint is `800px` in every rule. ✓
