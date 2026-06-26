# Mural Wall — roller-paint interactive (design)

**Date:** 2026-06-26
**Page:** `src/content/manual/gas-station-mural.md` (The Gas Station Mural, `section: story`, `era: mural`)
**Interactive key:** `mural-wall`

---

## Purpose

A simple paint app embedded in "The Gas Station Mural" page. The visitor sees a
bare concrete wall and rolls translucent pastel paint onto it to build a mural.
The interaction embodies the page's thesis: the real wall on California Ave SW
was repainted 100+ times by 200+ people, "no version precious… each one a
foundation for the next." Translucent, layered roller strokes make that idea
physical — every pass shows the passes underneath.

## Scope

In scope:

- A responsive `<canvas>` "concrete wall" the user paints on with a roller.
- A **directional roller**: a fixed-width bar laid perpendicular to the drag
  direction, so a diagonal drag paints a diagonal swath.
- Translucent paint (underlayers show through overlayers).
- A 6-color bright-pastel palette.
- A single "paint it over" control that clears back to bare concrete.
- Mouse + touch + stylus support via Pointer Events.
- Zine caption entry so the PDF replaces the island with caption + URL + QR.

Out of scope (YAGNI):

- Undo / history (deliberately omitted — layering is the point).
- Saving / downloading the image.
- Variable roller width or pressure sensitivity.
- Persisting the mural across reloads.

## User experience

1. The page shows a wide concrete wall (procedurally textured neutral gray) and
   a row of six pastel swatches; the first swatch is selected by default.
2. The user presses and drags across the wall. Paint lays down as a broad
   roller swath that **tilts to stay perpendicular to the direction of motion**.
   A single press without movement lays one stamp (default orientation).
3. Paint is semi-transparent (~0.55 alpha), so overlapping strokes blend and
   earlier layers remain partly visible.
4. Selecting another swatch changes the paint color for subsequent strokes.
5. "Paint it over" wipes the wall back to bare concrete and the user can start
   again.

## Rendering approach

**HTML5 Canvas 2D.** Chosen over SVG (DOM nodes accumulate per stroke; rotated
bar fills are awkward; hundreds of strokes degrade) and DOM divs (cannot do
paint blending). Canvas natively supports translucent fills, rotated stamps,
and high-frequency pointer sampling. This mirrors the existing `posterPole`
interactive's split of DOM-free pure logic from a thin React island.

## Architecture

New directory `src/interactives/muralWall/`, following the `posterPole` layout:

| File | Responsibility |
|------|----------------|
| `MuralWall.tsx` | React island. Owns canvas refs, pointer handlers, selected-color state, and the clear action. Imperatively draws to the canvas; React state only drives chrome (selected swatch). |
| `muralWall.module.css` | Layout + chrome styling. Uses CSS tokens only. |
| `geometry.ts` | Pure stroke math (no DOM). |
| `geometry.test.ts` | Unit tests for `geometry.ts`. |
| `paints.ts` | Palette data + guards; re-exports from the theme layer. |
| `paints.test.ts` | Unit tests for `paints.ts`. |

New theme data: `src/theme/muralPaints.ts` (+ `muralPaints.test.ts`) — the
single source of the paint colors and concrete base color, so no color is
hardcoded in the component (honors the project theme rule).

Wiring:

- `src/interactives/registry.ts` — add a `mural-wall` entry (key, label,
  description) alongside `poster-pole`.
- `src/components/Interactive.astro` — add a `name === 'mural-wall'` branch that
  renders `<MuralWall client:visible />`.
- `src/content/manual/gas-station-mural.md` → rename to `.mdx`; import
  `Interactive` and embed `<Interactive name="mural-wall" />` with a short lead-in
  line (and a closing line) in the page's voice.
- `scripts/zine/interactives.json` — add a `mural-wall` caption entry.

## Pure logic (`geometry.ts`)

DOM-free, deterministic, unit-tested:

- `strokeAngle(a: Point, b: Point): number` — angle of the movement vector from
  `a` to `b`, in radians. Returns a defined fallback (e.g. `0`) when the points
  coincide (zero-length move).
- `interpolatePoints(a: Point, b: Point, spacing: number): Point[]` — evenly
  spaced points along the segment so fast drags render as a continuous swath
  rather than dotted stamps. Always includes the endpoint; respects a minimum
  spacing > 0 (guard against infinite loops).
- `rollerBarCorners(center: Point, angle: number, width: number, length: number): Point[]`
  — the four corners of the roller bar, centered at `center`: the rectangle
  spans `width` **perpendicular** to `angle` (the broad roller dimension, the
  large value) and `length` **along** `angle` (the thin footprint in the travel
  direction, the small value). So a horizontal drag (`angle` 0) yields a tall,
  thin vertical bar. Returned in draw order; the component fills this polygon on
  the canvas with the selected translucent color.

`Point` is `{ x: number; y: number }`.

## Palette (`src/theme/muralPaints.ts` + `paints.ts`)

```ts
export interface Paint { name: string; color: string; }

export const MURAL_PAINTS: Paint[] = [
  { name: 'mint',  color: '#9ee6c4' },
  { name: 'sky',   color: '#9ec9f0' },
  { name: 'coral', color: '#f4a6a0' },
  { name: 'lemon', color: '#f2e29b' },
  { name: 'lilac', color: '#c6b3ec' },
  { name: 'peach', color: '#f4c79e' },
];

export const CONCRETE = '#bdb8b0'; // bare-wall base
```

(Final hex values may be tuned during implementation for the bright-pastel feel;
count stays at 6.) `paints.ts` re-exports these with guards used by tests
(non-empty palette, valid hex strings, default selection index 0).

## Canvas details

- **Sizing:** CSS sets a responsive box (~3:2). The backing store is sized to
  `clientWidth/Height × devicePixelRatio` and the context scaled by DPR so paint
  is crisp on retina. Recompute on resize.
- **Concrete texture:** drawn once on init and on clear — fill with `CONCRETE`,
  then scatter low-opacity light/dark speckles for a subtle aggregate look.
  Stored as the reset baseline.
- **Paint pass:** `ctx.globalAlpha ≈ 0.55`, `fillStyle = selected paint`,
  `globalCompositeOperation = 'source-over'`. For each pointer move, interpolate
  points between the previous and current position, and for each fill the
  `rollerBarCorners` polygon (rounded ends optional via small arc caps). Roller
  `width` ≈ 1/4 of the shorter wall dimension for a broad feel; `length` is the
  stamp footprint along the travel direction (small, since interpolation fills
  the gaps).
- **Pointer handling:** `pointerdown` starts a stroke and captures the pointer;
  `pointermove` extends it; `pointerup`/`pointercancel`/`pointerleave` ends it.
  `touch-action: none` on the canvas prevents scroll-while-painting on touch.

## Controls / chrome

- Six swatch buttons (the paint colors as backgrounds). The selected one gets a
  token-based outline/ring. `aria-pressed` reflects selection; each has an
  accessible label (the paint name).
- One "paint it over" button (text label, token-styled like `posterPole`'s
  reset) that repaints the concrete baseline.
- Canvas has `role="img"` / `aria-label` describing it as a paintable wall, and
  is keyboard-focusable; full keyboard painting is out of scope, but focus state
  is visible.

## Theming

- Paint colors + concrete come from `src/theme/muralPaints.ts` (data layer), not
  literals in the component.
- All chrome (borders, buttons, labels, fonts) uses existing CSS custom
  properties (`--ground`, `--ink`, `--ink-2`, `--accent`, `--font-mono`, type
  scale steps). No hardcoded chrome colors or fonts.

## Testing

Pure-logic unit tests only (no DOM, matching project policy):

- `geometry.test.ts`:
  - `strokeAngle` — cardinal and diagonal directions; zero-length fallback.
  - `interpolatePoints` — count/spacing along a known segment; includes endpoint;
    guards spacing ≤ 0.
  - `rollerBarCorners` — bar is perpendicular to the drag angle; correct width
    and length; corners centered on `center` (verify via midpoint + known cases,
    e.g. angle 0 → vertical bar).
- `paints.test.ts` / `muralPaints.test.ts`:
  - palette non-empty, exactly 6 entries, valid hex colors, unique names;
    `CONCRETE` is a valid hex.

Canvas drawing and pointer interaction are verified manually in the browser
(dev server + screenshot), not unit-tested.

## Acceptance criteria

- Dragging on the wall paints a broad roller swath that visibly tilts with the
  direction of motion (diagonal drag → diagonal band).
- Overlapping strokes blend; earlier layers remain partly visible (translucent).
- Six pastel swatches select the active color; selection is visible.
- "Paint it over" returns the wall to bare textured concrete.
- Works with mouse and touch; painting on touch does not scroll the page.
- `npm test`, `npm run check`, and `npm run build` all pass.
- The interactive appears on `/gas-station-mural/` and as `/lab/mural-wall/`.
- A zine caption entry exists for `mural-wall`.

## Risks / notes

- **Performance on fast drags:** mitigated by point interpolation and filling
  simple polygons; canvas handles this well.
- **Color-as-data vs CSS tokens:** the theme rule centralizes look-and-feel;
  putting the palette in `src/theme/` satisfies that intent since an
  arbitrary-length paint palette doesn't map cleanly to the fixed CSS token set.
- **Bright-pastel balance:** exact hexes tuned during implementation; the
  concrete gray must stay neutral enough that pastels read as bright over it.
