# Interactive Islands + Poster-Pole — Design (Plan 2)

**Date:** 2026-06-14
**Status:** Approved (design); pending spec review
**Related:** `docs/01_mandate.md`, `docs/superpowers/specs/2026-06-13-technical-foundation-design.md` (foundation), `docs/superpowers/plans/2026-06-13-foundation.md` (Plan 1, complete + deployed)

## Purpose

Add the **interactive islands** layer to the manual: a reusable pattern for
embedding inline interactive experiences inside markdown/MDX pages, plus the
**flagship poster-pole** interactive — the mandate's "little in-line game to post
posters to a pole." This is Plan 2 of the project (Plan 1 foundation is live at
https://vallandingham.me/bearisland-manual/).

Scope is deliberately bounded to **the island architecture + one polished
interactive**. The other two interactives from the foundation spec (the "Bill"
loop, the mural-layering toy) are a later plan; they will reuse this architecture.

## Decisions (from brainstorming)

1. **Scope:** island architecture + the flagship poster-pole only. Bill loop and
   mural toy deferred to a later plan.
2. **Poster-pole core:** a **free-play layering sandbox** — no win state. Tap the
   pole to slap posters up; they overlap and layer over older ones (palimpsest,
   "old messages as backdrop"). Running count + rotating caption.
3. **Poster art:** **stylized CSS/SVG word-posters** (mandate phrases) in theme
   colors — self-contained, no dependency on the image pipeline (a later plan).
4. **Placement:** **tap/click the pole** to slap the selected poster at that
   height with random rotation + x-jitter; a small tray picks the design.

## Architecture

### Island slot (`src/components/Interactive.astro`)
The MDX-facing slot. Usage in any `.md`/`.mdx`:

```mdx
<Interactive name="poster-pole" />
```

It statically imports the known interactive components and renders the one
matching `name` as a React island with `client:visible` (no client JS until the
element scrolls into view). An unknown `name` renders a visible, obvious fallback
(e.g., a bordered "Unknown interactive: <name>" notice) — never a silent blank.
Static imports (not dynamic-by-string) are required so Astro can hydrate the
island; `Interactive.astro` is the single place that maps name → island +
hydration directive.

### Registry (`src/interactives/registry.ts`)
Source-of-truth list of interactive metadata: `Array<{ key: string; label:
string; description: string }>`. Drives the sandbox index and provides the set of
valid keys. `key` values are the strings passed to `<Interactive name>`.

### Experiments sandbox (`src/pages/lab/`)
- `src/pages/lab/[key].astro` — `getStaticPaths` over registry keys; renders each
  interactive standalone/full-bleed at `/lab/<key>/` for isolated prototyping.
- `src/pages/lab/index.astro` — lists the registry entries with links.
This mirrors Bear Island's "experiments sandbox": prototype an effect in isolation
before/while embedding it in content.

### Conventions
- Interactives read theme tokens via `var(--*)` only (no hardcoded color/font),
  consistent with the foundation's theme isolation.
- Interactives honor `prefers-reduced-motion`: collapse the slap/spring animations
  to instant appearance.

## Poster-pole interactive

### Files (`src/interactives/posterPole/`)
- `PosterPole.tsx` — the React island (presentation + interaction + state).
- `posters.ts` — the poster design dataset.
- `placement.ts` (+ `.test.ts`) — pure placement math.
- `captions.ts` (+ `.test.ts`) — pure rotating-caption logic.

### Behavior
- A vertical **pole** (CSS/SVG) centered in a bounded, inline stage (compact;
  responsive; mobile-friendly). The pole has a tap/click hit-area.
- Tapping the pole adds the **currently selected** poster at the tapped height
  (`y`), with a random **rotation** (≈ ±8°) and small **x-jitter**, rendered on
  top of (overlapping) older posters — the palimpsest effect.
- A small **tray** shows the poster designs; tapping one selects it as current.
  (Default/first design selected initially.)
- A running **counter** ("N posters up") that keeps incrementing.
- A **rotating caption** beneath/beside the stage, chosen by post count
  (`captionForCount(n)`) from a short list ("proof you exist", "old messages, new
  backdrop", "skin in the game", …).
- A whimsical **reset** control ("scrape it down") clears the pole and count.
- **Animation:** a quick Motion "slap" (scale/rotate-in) on placement. Under
  reduced motion, posters appear instantly with no spring.
- **Perf cap:** the number of poster DOM nodes is capped (≈80); when exceeded, the
  oldest node is removed from the DOM (the visual stack stays deep enough to read
  as layered), while the counter continues to climb.

### Posters (`posters.ts`)
~6–8 entries. Each: `{ id: string; text: string; tone: 'accent' | 'accent-2' |
'ink' | 'ground'; treatment: ... }` rendered as a CSS/SVG card — a phrase in
display/mono type, theme colors, slight riso offset/overprint, torn/taped edges.
Phrases drawn from the mandate vocabulary (e.g., "PROOF YOU EXIST", "SKIN IN THE
GAME", "DON'T BE A BILL", "WHO GIVES YOU THE RIGHT?", "MAKE A DUCK"). Exact
`treatment` field shape is an implementation detail finalized in the plan; the
invariant is: ids unique, text non-empty, tone is a valid token role.

### Pure logic (kept out of the component, unit-tested)
- `placement.ts`: `placePoster(input: { clickYFraction: number; index: number;
  rng: () => number }): { xPct: number; yPct: number; angleDeg: number }` —
  computes a clamped position/angle from a tap point and an **injected RNG** (so
  tests are deterministic; the component passes `Math.random` at runtime).
  Tested: angle within ±8°, x/y clamped to the pole bounds.
- `captions.ts`: `captionForCount(n: number): string` — pure mapping from post
  count to a caption (cycles/steps through the list). Tested: known counts →
  expected captions; never throws for n = 0 or large n.

## Integration
Add `src/content/manual/02-poster-era.mdx` (the Poster Era; `order: 2`, `era:
poster`, `type: story`), authored from the mandate's 2016–2020 poster era, that
imports and embeds `<Interactive name="poster-pole" />`. This proves the slot
end-to-end, exercises MDX rendering through the existing `[...slug].astro` route +
`Prose` + `ManualPage`, and fleshes out the manual (it will appear in the TOC
between "Why We Make Propaganda" (1) and "Don't Be a Bill" (4)).

MDX note: the `.mdx` file imports `Interactive.astro` at its top and uses
`<Interactive name="poster-pole" />`; the `client:visible` directive lives inside
`Interactive.astro` (an `.astro` file), which is where Astro processes it.

## Testing
- **Vitest (node env)** on pure logic only: `placement` (jitter range + clamping),
  `captions` (count → caption), and an invariant test over `posters.ts` +
  `registry.ts` (unique keys/ids, required fields present, tones valid).
- **Interactive behavior verified in a real browser** (Playwright): tapping adds a
  poster at the tap height with rotation; posters layer; tray selection changes the
  current design; counter increments; reset clears; reduced-motion path renders
  without animation. Same test split as Plan 1 — no new jsdom/testing-library deps.
- `npm run check`, `npm test`, `npm run build` all green before completion.

## Out of scope (later plans)
- The "Bill" loop and mural-layering interactives (reuse this architecture).
- Real poster photographs / the `sharp` image + riso-dither pipeline.
- Audio, sharing/export of a finished pole, persistence across reloads.

## Success criteria
- `<Interactive name="poster-pole" />` works inside an MDX manual page, hydrating
  only when scrolled into view; an unknown name shows a visible fallback.
- The poster-pole toy is fun and on-brand: tap to slap layered riso word-posters,
  tray selection, running count, rotating caption, reset; theme-tokened; reduced
  motion respected.
- `/lab/poster-pole/` renders the toy standalone for prototyping.
- Pure logic is unit-tested; behavior browser-verified; check/test/build green;
  deploys via the existing Pages workflow.
