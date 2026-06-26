# Mural Wall Roller-Paint Interactive — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `mural-wall` interactive to "The Gas Station Mural" page — a concrete wall the visitor rolls translucent pastel paint onto, with a directional roller that tilts perpendicular to the drag.

**Architecture:** A thin React island (`MuralWall.tsx`) does imperative Canvas 2D drawing across three canvases — a visible compositing canvas, an offscreen committed "wall", and an offscreen "wet" layer for the in-progress stroke — so each stroke is translucent over prior layers without intra-stroke buildup. All stroke math lives in DOM-free, unit-tested helpers (`geometry.ts`). Paint colors live in the theme layer (`src/theme/muralPaints.ts`).

**Tech Stack:** Astro 5, React 19 islands, Canvas 2D, Pointer Events, Vitest, TypeScript.

## Global Constraints

- **Theme rule:** never hardcode color or font in components/content. Paint colors + concrete base come from `src/theme/muralPaints.ts`; all chrome uses existing CSS custom properties (`--ground`, `--ink`, `--ink-2`, `--accent`, `--font-mono`, `--text-step-*`).
- **Tests = pure logic only** (no DOM, no canvas, no Astro rendering). Tests live beside source as `*.test.ts`. Use Vitest (`import { describe, it, expect } from 'vitest'`).
- **TypeScript must pass** `npm run check` (astro check + `tsc --noEmit`) with 0 errors.
- **Commit trailer:** every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
  ```
- **Interactive wiring:** lab pages auto-generate from `src/interactives/registry.ts` (`/lab/<key>/`). Embedding in content requires the page be `.mdx`.
- Commands: `npm test`, `npm run check`, `npm run build`, `npm run dev` (serves at `http://localhost:4321/bearisland-manual/`).

---

### Task 1: Paint palette theme data

**Files:**
- Create: `src/theme/muralPaints.ts`
- Test: `src/theme/muralPaints.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `interface Paint { name: string; color: string }`
  - `const MURAL_PAINTS: Paint[]` — exactly 6 bright pastels, unique names, `#rrggbb` colors.
  - `const CONCRETE: string` — `#rrggbb` bare-wall base color.

- [ ] **Step 1: Write the failing test**

`src/theme/muralPaints.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { MURAL_PAINTS, CONCRETE } from './muralPaints';

const HEX = /^#[0-9a-f]{6}$/i;

describe('mural paints', () => {
  it('has exactly 6 paints', () => {
    expect(MURAL_PAINTS).toHaveLength(6);
  });

  it('each paint has a name and a valid hex color', () => {
    for (const p of MURAL_PAINTS) {
      expect(p.name.trim().length).toBeGreaterThan(0);
      expect(p.color).toMatch(HEX);
    }
  });

  it('paint names are unique', () => {
    const names = MURAL_PAINTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('concrete is a valid hex color', () => {
    expect(CONCRETE).toMatch(HEX);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- muralPaints`
Expected: FAIL — cannot resolve `./muralPaints`.

- [ ] **Step 3: Write minimal implementation**

`src/theme/muralPaints.ts`:
```ts
export interface Paint {
  name: string;
  color: string;
}

/** Bright pastel paints for the mural-wall interactive. The single source of
 *  truth for paint colors, kept in the theme layer (no color in components). */
export const MURAL_PAINTS: Paint[] = [
  { name: 'mint', color: '#9fe6c4' },
  { name: 'sky', color: '#9ecbf2' },
  { name: 'coral', color: '#f5a8a1' },
  { name: 'lemon', color: '#f3e59c' },
  { name: 'lilac', color: '#c7b4ee' },
  { name: 'peach', color: '#f6c79c' },
];

/** Bare concrete-wall base color. */
export const CONCRETE = '#bdb8b0';
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- muralPaints`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/theme/muralPaints.ts src/theme/muralPaints.test.ts
git commit -m "feat(theme): add mural paint palette + concrete base

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: Paints re-export + interactive constants

**Files:**
- Create: `src/interactives/muralWall/paints.ts`
- Test: `src/interactives/muralWall/paints.test.ts`

**Interfaces:**
- Consumes: `MURAL_PAINTS`, `CONCRETE`, `Paint` from `../../theme/muralPaints`.
- Produces:
  - re-exports `MURAL_PAINTS`, `CONCRETE`, type `Paint`.
  - `const DEFAULT_PAINT_INDEX = 0` — initially selected swatch.
  - `const PAINT_ALPHA = 0.55` — per-stroke opacity (0..1) so underlayers show through.

- [ ] **Step 1: Write the failing test**

`src/interactives/muralWall/paints.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { MURAL_PAINTS, CONCRETE, DEFAULT_PAINT_INDEX, PAINT_ALPHA } from './paints';

describe('muralWall paints', () => {
  it('re-exports the palette and concrete', () => {
    expect(MURAL_PAINTS.length).toBeGreaterThan(0);
    expect(typeof CONCRETE).toBe('string');
  });

  it('default paint index is within the palette', () => {
    expect(DEFAULT_PAINT_INDEX).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_PAINT_INDEX).toBeLessThan(MURAL_PAINTS.length);
  });

  it('paint alpha is translucent (0 < a < 1)', () => {
    expect(PAINT_ALPHA).toBeGreaterThan(0);
    expect(PAINT_ALPHA).toBeLessThan(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- muralWall/paints`
Expected: FAIL — cannot resolve `./paints`.

- [ ] **Step 3: Write minimal implementation**

`src/interactives/muralWall/paints.ts`:
```ts
import { MURAL_PAINTS, CONCRETE, type Paint } from '../../theme/muralPaints';

export { MURAL_PAINTS, CONCRETE, type Paint };

/** Swatch selected when the wall first loads. */
export const DEFAULT_PAINT_INDEX = 0;

/** Per-stroke opacity so each pass lets earlier layers show through. */
export const PAINT_ALPHA = 0.55;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- muralWall/paints`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/muralWall/paints.ts src/interactives/muralWall/paints.test.ts
git commit -m "feat(mural-wall): re-export palette + paint constants

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: Stroke geometry (pure logic)

**Files:**
- Create: `src/interactives/muralWall/geometry.ts`
- Test: `src/interactives/muralWall/geometry.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `interface Point { x: number; y: number }`
  - `strokeAngle(a: Point, b: Point): number` — `atan2` of the vector a→b in radians; returns `0` when a and b coincide.
  - `interpolatePoints(a: Point, b: Point, spacing: number): Point[]` — evenly spaced points from just after `a` through `b` (endpoint always included); returns `[b]` when `spacing <= 0`.
  - `rollerBarCorners(center: Point, angle: number, width: number, length: number): Point[]` — 4 corners of a rectangle centered at `center`, spanning `width` perpendicular to `angle` and `length` along `angle`. (angle 0 → tall thin vertical bar.)

- [ ] **Step 1: Write the failing test**

`src/interactives/muralWall/geometry.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { strokeAngle, interpolatePoints, rollerBarCorners } from './geometry';

describe('strokeAngle', () => {
  it('is 0 for rightward motion', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 5, y: 0 })).toBeCloseTo(0);
  });

  it('is PI/2 for downward motion', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 0, y: 5 })).toBeCloseTo(Math.PI / 2);
  });

  it('is PI/4 for a down-right diagonal', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 3, y: 3 })).toBeCloseTo(Math.PI / 4);
  });

  it('falls back to 0 for a zero-length move', () => {
    expect(strokeAngle({ x: 2, y: 2 }, { x: 2, y: 2 })).toBe(0);
  });
});

describe('interpolatePoints', () => {
  it('spaces points along the segment and includes the endpoint', () => {
    const pts = interpolatePoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 5);
    expect(pts).toEqual([
      { x: 5, y: 0 },
      { x: 10, y: 0 },
    ]);
  });

  it('returns just the endpoint when the move is shorter than spacing', () => {
    expect(interpolatePoints({ x: 0, y: 0 }, { x: 2, y: 0 }, 5)).toEqual([{ x: 2, y: 0 }]);
  });

  it('guards spacing <= 0 by returning the endpoint', () => {
    expect(interpolatePoints({ x: 0, y: 0 }, { x: 9, y: 9 }, 0)).toEqual([{ x: 9, y: 9 }]);
  });
});

describe('rollerBarCorners', () => {
  it('lays the bar perpendicular to a horizontal drag (angle 0)', () => {
    // width spans the perpendicular (y) axis, length spans along (x) axis
    const c = rollerBarCorners({ x: 0, y: 0 }, 0, 10, 2);
    const xs = c.map((p) => p.x);
    const ys = c.map((p) => p.y);
    expect(Math.max(...xs)).toBeCloseTo(1); // length/2
    expect(Math.min(...xs)).toBeCloseTo(-1);
    expect(Math.max(...ys)).toBeCloseTo(5); // width/2
    expect(Math.min(...ys)).toBeCloseTo(-5);
  });

  it('returns 4 corners centered on the given point', () => {
    const c = rollerBarCorners({ x: 4, y: 7 }, Math.PI / 4, 8, 4);
    expect(c).toHaveLength(4);
    const cx = c.reduce((s, p) => s + p.x, 0) / 4;
    const cy = c.reduce((s, p) => s + p.y, 0) / 4;
    expect(cx).toBeCloseTo(4);
    expect(cy).toBeCloseTo(7);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- muralWall/geometry`
Expected: FAIL — cannot resolve `./geometry`.

- [ ] **Step 3: Write minimal implementation**

`src/interactives/muralWall/geometry.ts`:
```ts
export interface Point {
  x: number;
  y: number;
}

/** Angle (radians) of the movement vector a→b. Zero-length move falls back to 0. */
export function strokeAngle(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return 0;
  return Math.atan2(dy, dx);
}

/**
 * Evenly spaced points from just past `a` through `b` (endpoint always
 * included) so a fast drag renders as a continuous swath. `spacing <= 0`
 * returns just the endpoint.
 */
export function interpolatePoints(a: Point, b: Point, spacing: number): Point[] {
  if (spacing <= 0) return [b];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.floor(dist / spacing));
  const pts: Point[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: a.x + dx * t, y: a.y + dy * t });
  }
  return pts;
}

/**
 * Four corners (draw order) of the roller bar centered at `center`: it spans
 * `width` perpendicular to `angle` (the broad roller dimension) and `length`
 * along `angle` (the thin footprint in the travel direction).
 */
export function rollerBarCorners(
  center: Point,
  angle: number,
  width: number,
  length: number,
): Point[] {
  const ax = Math.cos(angle); // unit vector along the drag
  const ay = Math.sin(angle);
  const px = -Math.sin(angle); // unit vector perpendicular to the drag
  const py = Math.cos(angle);
  const hl = length / 2;
  const hw = width / 2;
  return [
    { x: center.x - ax * hl - px * hw, y: center.y - ay * hl - py * hw },
    { x: center.x + ax * hl - px * hw, y: center.y + ay * hl - py * hw },
    { x: center.x + ax * hl + px * hw, y: center.y + ay * hl + py * hw },
    { x: center.x - ax * hl + px * hw, y: center.y - ay * hl + py * hw },
  ];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- muralWall/geometry`
Expected: PASS (9 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/muralWall/geometry.ts src/interactives/muralWall/geometry.test.ts
git commit -m "feat(mural-wall): stroke geometry helpers

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: MuralWall component + registry wiring (viewable in /lab)

**Files:**
- Create: `src/interactives/muralWall/MuralWall.tsx`
- Create: `src/interactives/muralWall/muralWall.module.css`
- Modify: `src/interactives/registry.ts`
- Modify: `src/components/Interactive.astro`

**Interfaces:**
- Consumes: `MURAL_PAINTS`, `CONCRETE`, `PAINT_ALPHA`, `DEFAULT_PAINT_INDEX` from `./paints`; `strokeAngle`, `interpolatePoints`, `rollerBarCorners`, `Point` from `./geometry`.
- Produces: default export `MuralWall` React component; `mural-wall` registry entry; `Interactive.astro` branch rendering `<MuralWall client:visible />`.

This task has no pure-logic unit test (canvas + pointer is verified manually). Verification is the dev server + browser at the end.

- [ ] **Step 1: Create the stylesheet**

`src/interactives/muralWall/muralWall.module.css`:
```css
.stage {
  background: var(--ground);
  border: 2px solid var(--ink);
  padding: 1rem;
  display: grid;
  gap: 1rem;
  font-family: var(--font-mono);
  color: var(--ink);
}
.palette { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.swatch {
  width: 2rem;
  height: 2rem;
  border: 2px solid var(--ink);
  cursor: pointer;
  padding: 0;
  outline-offset: 2px;
}
.swatch[aria-pressed='true'] { outline: 3px solid var(--accent); }
.canvas {
  width: 100%;
  aspect-ratio: 3 / 2;
  display: block;
  border: 2px solid var(--ink);
  cursor: crosshair;
  touch-action: none;
  background: var(--ground);
}
.canvas:focus-visible { outline: 3px solid var(--accent); }
.footer { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.hint { color: var(--ink-2); font-style: italic; flex: 1; min-width: 12ch; }
.reset {
  font-family: var(--font-mono);
  font-size: var(--text-step--1);
  text-transform: uppercase;
  border: 2px solid var(--ink);
  background: transparent;
  color: var(--ink);
  padding: 0.3rem 0.6rem;
  cursor: pointer;
}
.reset:hover { background: var(--ink); color: var(--ground); }
```

- [ ] **Step 2: Create the component**

`src/interactives/muralWall/MuralWall.tsx`:
```tsx
import { useRef, useState, useEffect, useCallback, type PointerEvent } from 'react';
import { MURAL_PAINTS, CONCRETE, PAINT_ALPHA, DEFAULT_PAINT_INDEX } from './paints';
import { strokeAngle, interpolatePoints, rollerBarCorners, type Point } from './geometry';
import styles from './muralWall.module.css';

/** Paint the bare concrete baseline (flat fill + subtle aggregate speckle). */
function paintConcrete(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = CONCRETE;
  ctx.fillRect(0, 0, w, h);
  const specks = Math.floor((w * h) / 900);
  for (let i = 0; i < specks; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 1.5 + 0.4;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function MuralWall() {
  const viewRef = useRef<HTMLCanvasElement>(null); // visible compositing canvas
  const wallRef = useRef<HTMLCanvasElement | null>(null); // committed layers
  const wetRef = useRef<HTMLCanvasElement | null>(null); // in-progress stroke
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const drawingRef = useRef(false);
  const lastRef = useRef<Point | null>(null);

  const [selected, setSelected] = useState(DEFAULT_PAINT_INDEX);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const render = useCallback(() => {
    const view = viewRef.current;
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!view || !wall || !wet) return;
    const ctx = view.getContext('2d');
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(wall, 0, 0);
    ctx.globalAlpha = PAINT_ALPHA;
    ctx.drawImage(wet, 0, 0);
    ctx.globalAlpha = 1;
  }, []);

  const setup = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const rect = view.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    sizeRef.current = { w, h, dpr };
    view.width = w;
    view.height = h;
    if (!wallRef.current) wallRef.current = document.createElement('canvas');
    if (!wetRef.current) wetRef.current = document.createElement('canvas');
    for (const c of [wallRef.current, wetRef.current]) {
      c.width = w;
      c.height = h;
    }
    const wallCtx = wallRef.current.getContext('2d');
    if (wallCtx) paintConcrete(wallCtx, w, h);
    render();
  }, [render]);

  useEffect(() => {
    setup();
    const view = viewRef.current;
    if (!view) return;
    const ro = new ResizeObserver(() => setup());
    ro.observe(view);
    return () => ro.disconnect();
  }, [setup]);

  function toDevice(e: PointerEvent<HTMLCanvasElement>): Point {
    const view = viewRef.current!;
    const rect = view.getBoundingClientRect();
    const dpr = sizeRef.current.dpr;
    return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
  }

  function rollerWidth(): number {
    const { w, h } = sizeRef.current;
    return Math.min(w, h) / 4;
  }

  function stampWet(center: Point, angle: number) {
    const wet = wetRef.current;
    if (!wet) return;
    const ctx = wet.getContext('2d');
    if (!ctx) return;
    const rw = rollerWidth();
    const rl = rw * 0.4;
    const corners = rollerBarCorners(center, angle, rw, rl);
    ctx.globalAlpha = 1;
    ctx.fillStyle = MURAL_PAINTS[selectedRef.current].color;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fill();
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    viewRef.current?.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const p = toDevice(e);
    lastRef.current = p;
    stampWet(p, 0); // initial dab, default orientation
    render();
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const p = toDevice(e);
    const last = lastRef.current ?? p;
    const angle = strokeAngle(last, p);
    const spacing = rollerWidth() * 0.4 * 0.5;
    for (const pt of interpolatePoints(last, p, spacing)) stampWet(pt, angle);
    lastRef.current = p;
    render();
  }

  function endStroke() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastRef.current = null;
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!wall || !wet) return;
    const wallCtx = wall.getContext('2d');
    const wetCtx = wet.getContext('2d');
    if (!wallCtx || !wetCtx) return;
    const { w, h } = sizeRef.current;
    wallCtx.globalAlpha = PAINT_ALPHA; // bake the stroke at stroke opacity
    wallCtx.drawImage(wet, 0, 0);
    wallCtx.globalAlpha = 1;
    wetCtx.clearRect(0, 0, w, h);
    render();
  }

  function clearWall() {
    const wall = wallRef.current;
    const wet = wetRef.current;
    if (!wall || !wet) return;
    const { w, h } = sizeRef.current;
    const wallCtx = wall.getContext('2d');
    const wetCtx = wet.getContext('2d');
    if (!wallCtx || !wetCtx) return;
    paintConcrete(wallCtx, w, h);
    wetCtx.clearRect(0, 0, w, h);
    render();
  }

  return (
    <div className={styles.stage}>
      <div className={styles.palette} role="group" aria-label="Paint colors">
        {MURAL_PAINTS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={styles.swatch}
            style={{ background: p.color }}
            aria-label={p.name}
            aria-pressed={i === selected}
            onClick={() => setSelected(i)}
          />
        ))}
      </div>

      <canvas
        ref={viewRef}
        className={styles.canvas}
        role="img"
        aria-label="Concrete wall — drag to roll paint onto it"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onPointerLeave={endStroke}
      />

      <div className={styles.footer}>
        <span className={styles.hint}>Roll it on. Layer over what's there — nothing is precious.</span>
        <button type="button" className={styles.reset} onClick={clearWall}>
          paint it over
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Add the registry entry**

In `src/interactives/registry.ts`, add a second entry to the `INTERACTIVES` array (after the `poster-pole` object):
```ts
  {
    key: 'mural-wall',
    label: 'Mural Wall',
    description: 'Roll bright pastel paint onto a concrete wall — layer over what\'s there.',
  },
```

- [ ] **Step 4: Wire the Interactive component**

In `src/components/Interactive.astro`, add the import and a branch. Change the frontmatter import block to:
```astro
---
import PosterPole from '../interactives/posterPole/PosterPole.tsx';
import MuralWall from '../interactives/muralWall/MuralWall.tsx';

interface Props {
  name: string;
}
const { name } = Astro.props;
---
```
And change the render block to:
```astro
{
  name === 'poster-pole' ? (
    <PosterPole client:visible />
  ) : name === 'mural-wall' ? (
    <MuralWall client:visible />
  ) : (
    <div class="interactive-unknown">Unknown interactive: {name}</div>
  )
}
```
(Leave the existing `<style>` block unchanged.)

- [ ] **Step 5: Verify types + registry test pass**

Run: `npm run check`
Expected: 0 errors.

Run: `npm test -- registry`
Expected: PASS (the existing registry test still passes; `mural-wall` is additive).

- [ ] **Step 6: Manually verify in the browser**

Start the dev server:
```bash
npm run dev
```
Open `http://localhost:4321/bearisland-manual/lab/mural-wall/` and confirm:
- A gray concrete wall renders with six pastel swatches above it.
- Dragging paints a broad roller swath that **tilts perpendicular to the drag** (drag diagonally → diagonal band).
- Overlapping different-colored strokes blend; earlier layers show through (translucent).
- Selecting a swatch changes the paint color; the selected swatch shows the accent ring.
- "paint it over" returns the wall to bare concrete.
- Works with mouse drag; page does not scroll while painting on a touch device.

Stop the dev server when done.

- [ ] **Step 7: Commit**

```bash
git add src/interactives/muralWall/MuralWall.tsx src/interactives/muralWall/muralWall.module.css src/interactives/registry.ts src/components/Interactive.astro
git commit -m "feat(mural-wall): canvas roller-paint island + registry wiring

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: Embed on the Gas Station Mural page + zine caption

**Files:**
- Rename + Modify: `src/content/manual/gas-station-mural.md` → `src/content/manual/gas-station-mural.mdx`
- Modify: `scripts/zine/interactives.json`

**Interfaces:**
- Consumes: the `mural-wall` interactive (Task 4).
- Produces: the interactive embedded in the published page; a zine caption entry.

- [ ] **Step 1: Rename the page to .mdx**

```bash
git mv src/content/manual/gas-station-mural.md src/content/manual/gas-station-mural.mdx
```

- [ ] **Step 2: Add the import + embed**

In `src/content/manual/gas-station-mural.mdx`, add the import immediately after the closing frontmatter `---` line:
```mdx
import Interactive from '../../components/Interactive.astro';
```
Then, after the final paragraph (the one ending "The wall is still there."), add:
```mdx

Take a turn. Roll some color on, layer over what's already there — no version is
precious.

<Interactive name="mural-wall" />
```

- [ ] **Step 3: Add the zine caption**

Replace the contents of `scripts/zine/interactives.json` with:
```json
{
  "poster-pole": "The poster pole — type a message and put it up, then layer another over it.",
  "mural-wall": "The mural wall — roll bright pastel paint onto bare concrete and layer it up, just like California Ave SW."
}
```

- [ ] **Step 4: Verify build + full suite**

Run: `npm test`
Expected: PASS (all suites, including the new muralPaints / paints / geometry tests).

Run: `npm run check`
Expected: 0 errors.

Run: `npm run build`
Expected: build completes; output includes `/gas-station-mural/index.html` and `/lab/mural-wall/index.html`.

- [ ] **Step 5: Manually verify the page**

```bash
npm run dev
```
Open `http://localhost:4321/bearisland-manual/gas-station-mural/` and confirm the mural-wall interactive renders below the story text and paints correctly. Stop the dev server.

- [ ] **Step 6: Commit**

```bash
git add src/content/manual/gas-station-mural.mdx scripts/zine/interactives.json
git commit -m "feat(content): embed mural-wall on the Gas Station Mural page

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review

**Spec coverage:**
- Concrete wall canvas → Task 4 (`paintConcrete`, canvas). ✓
- Directional perpendicular roller → Task 3 (`rollerBarCorners`) + Task 4 (`stampWet`). ✓
- Translucent layering (underlayers show through) → Task 4 (offscreen wet layer baked at `PAINT_ALPHA`). ✓
- 6 bright-pastel palette → Task 1. ✓
- Color + Clear controls, no undo → Task 4 (swatches + "paint it over"). ✓
- Pointer/touch support, no scroll-while-painting → Task 4 (Pointer Events + `touch-action: none`). ✓
- Palette as theme data, chrome via tokens → Task 1 + CSS in Task 4. ✓
- Registry / Interactive.astro / lab page / page embed → Tasks 4 & 5. ✓
- Zine caption → Task 5. ✓
- Pure-logic unit tests → Tasks 1–3. ✓

**Placeholder scan:** No TBD/TODO; all code shown in full. ✓

**Type consistency:** `Point` defined in Task 3, consumed in Task 4. `MURAL_PAINTS`/`CONCRETE`/`Paint` defined Task 1, re-exported Task 2, consumed Task 4. `DEFAULT_PAINT_INDEX`/`PAINT_ALPHA` defined Task 2, consumed Task 4. `rollerBarCorners(center, angle, width, length)` signature matches between Tasks 3 and 4. ✓
