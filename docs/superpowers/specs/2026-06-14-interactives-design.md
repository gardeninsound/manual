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
3. **Poster content:** the user **types the message** on the poster (short
   character limit). Preset **starting phrases** ("glad you are here", "look!",
   "around town", …) seed/suggest the text. The poster is a stylized CSS/SVG riso
   card whose *visual treatment* (color/type) is auto-assigned so the wall stays
   varied — self-contained, no image-pipeline dependency.
4. **Placement:** type a message, then **tap/click the pole** to slap that poster
   up at the tapped height with random rotation + x-jitter, layered over older
   ones.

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
- `posters.ts` — `SUGGESTIONS` (starting phrases) + `TREATMENTS` (visual styles).
- `message.ts` (+ `.test.ts`) — pure message clamp / postable check.
- `placement.ts` (+ `.test.ts`) — pure placement math.
- `treatment.ts` (+ `.test.ts`) — pure visual-treatment selection.
- `captions.ts` (+ `.test.ts`) — pure rotating-caption logic.

### Behavior
- A vertical **pole** (CSS/SVG) centered in a bounded, inline stage (compact;
  responsive; mobile-friendly). The pole has a tap/click hit-area.
- A **text input** where the user types the poster message, with a **simple
  character limit** (28 chars) and a visible remaining-character indicator.
  Empty input → posting is disabled (or a gentle nudge).
- A row of **suggestion chips** ("glad you are here", "look!", "around town", …);
  tapping one fills the input with that phrase. The input also starts pre-seeded
  with one of these so the toy reads clearly on first glance.
- Tapping the **pole** slaps a poster carrying the **current input text** at the
  tapped height (`y`), with a random **rotation** (≈ ±8°) and small **x-jitter**,
  rendered on top of (overlapping) older posters — the palimpsest effect. The
  input text persists after posting (so you can post again or edit).
- Each posted poster gets an **auto-assigned visual treatment** (color tone + type
  style from a small set) so the wall stays varied even with repeated text.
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

### Posters & suggestions (`posters.ts`)
The poster *text* is user-typed; this module supplies the supporting data:

- `SUGGESTIONS: string[]` — starting/example phrases used to seed the input and as
  the suggestion chips: e.g., `"glad you are here"`, `"look!"`, `"around town"`,
  plus a few more in the same warm/sly voice. Invariant: non-empty, each within
  the character limit.
- `TREATMENTS: Treatment[]` — a small set (~4–6) of visual styles a posted poster
  can take, where `Treatment = { tone: 'accent' | 'accent-2' | 'ink'; font:
  'display' | 'mono'; ... }` mapping to theme tokens, giving each poster a varied
  riso card look (color + type + slight offset/overprint, torn/taped edges).
  Invariant: at least one treatment; tones map to valid token roles.

A posted poster is `{ id: string; text: string; treatment: Treatment; xPct;
yPct; angleDeg }`. `text` is the (clamped, non-empty) user message; `treatment`
is auto-assigned at post time (see pure logic).

### Pure logic (kept out of the component, unit-tested)
- `message.ts`: `clampMessage(raw: string, limit = 28): string` — trims and
  truncates the typed input to the character limit; collapses nothing else
  (preserve the user's words). `isPostable(text: string): boolean` — true when the
  clamped message is non-empty. Tested: over-limit truncates to `limit`,
  whitespace-only → not postable, normal text passes through.
- `placement.ts`: `placePoster(input: { clickYFraction: number; rng: () =>
  number }): { xPct: number; yPct: number; angleDeg: number }` — computes a
  clamped position/angle from a tap point and an **injected RNG** (deterministic
  tests; the component passes `Math.random` at runtime). Tested: angle within ±8°,
  x/y clamped to pole bounds.
- `treatment.ts`: `pickTreatment(rng: () => number): Treatment` (or by index) —
  selects a visual treatment from `TREATMENTS`. Tested: always returns a member of
  `TREATMENTS`; covers the range across rng inputs.
- `captions.ts`: `captionForCount(n: number): string` — pure mapping from post
  count to a caption. Tested: known counts → expected captions; never throws for
  n = 0 or large n.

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
- **Vitest (node env)** on pure logic only: `message` (truncate/postable),
  `placement` (jitter range + clamping), `treatment` (always valid member),
  `captions` (count → caption), and an invariant test over `posters.ts` +
  `registry.ts` (unique keys, suggestions within limit, treatments non-empty/valid
  tones).
- **Interactive behavior verified in a real browser** (Playwright): typing a
  message respects the char limit; a suggestion chip fills the input; tapping the
  pole adds a poster carrying that text at the tap height with rotation; posters
  layer; counter increments; reset clears; reduced-motion path renders without
  animation. Same test split as Plan 1 — no new jsdom/testing-library deps.
- `npm run check`, `npm test`, `npm run build` all green before completion.

## Out of scope (later plans)
- The "Bill" loop and mural-layering interactives (reuse this architecture).
- Real poster photographs / the `sharp` image + riso-dither pipeline.
- Audio, sharing/export of a finished pole, persistence across reloads.

## Success criteria
- `<Interactive name="poster-pole" />` works inside an MDX manual page, hydrating
  only when scrolled into view; an unknown name shows a visible fallback.
- The poster-pole toy is fun and on-brand: type a message (char-limited) with
  starting-phrase suggestions, tap the pole to slap it up as a layered riso
  poster, running count, rotating caption, reset; theme-tokened; reduced motion
  respected.
- `/lab/poster-pole/` renders the toy standalone for prototyping.
- Pure logic is unit-tested; behavior browser-verified; check/test/build green;
  deploys via the existing Pages workflow.
