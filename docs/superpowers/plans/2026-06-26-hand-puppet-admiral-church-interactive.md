# Hand Puppet Interactive (Admiral Church) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `hand-puppet` interactive to "The Admiral Church" page — an SVG hand puppet whose gaze follows the cursor (X+Y), that yaps when you press and hold (with comic "speaking" lines, no audio), and that wakes when the cursor is on its stage and rests when it leaves.

**Architecture:** A thin React SVG island (`HandPuppet.tsx`) renders articulated parts (rotating head, hinged jaw, translating pupils, eyelids, brows, speaking lines) driven by Motion springs. Pure, DOM-free mapping (`puppet.ts`) turns cursor fractions into gaze targets and the press state + elapsed time into jaw openness; it is unit-tested. Colors come from the existing church-era CSS tokens (purple/gold) — no new color data.

**Tech Stack:** Astro 5, React 19 islands, SVG, Motion (`motion/react`: `motion`, `useSpring`, `useTransform`, `useReducedMotion`), Pointer Events, Vitest, TypeScript.

## Global Constraints

- **Theme rule:** never hardcode color or font. Puppet/stage fills use CSS custom properties from the church-era palette (`--accent` purple, `--accent-2` gold, `--ink`, `--ground`); chrome/labels use `--font-mono`, `--ink`, `--ink-2`, `--text-step-*`. No literal hex or font-family in component/CSS.
- **No audio.** Talking is conveyed visually (jaw + speaking lines) only.
- **Tests = pure logic only** (no DOM, no SVG, no Astro). Tests live beside source as `*.test.ts`, using Vitest (`import { describe, it, expect } from 'vitest'`). The SVG island has no unit test (verified in-browser).
- **TypeScript must pass** `npm run check` (astro check + `tsc --noEmit`) with 0 errors.
- **Commit trailer:** every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
  ```
- **Interactive wiring:** lab pages auto-generate from `src/interactives/registry.ts` (`/lab/<key>/`). Embedding in content requires the page be `.mdx`.
- Commands: `npm test`, `npm run check`, `npm run build`, `npm run dev` (serves at `http://localhost:4321/bearisland-manual/`).

---

### Task 1: Puppet mapping logic (pure)

**Files:**
- Create: `src/interactives/handPuppet/puppet.ts`
- Test: `src/interactives/handPuppet/puppet.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `clamp(v: number, lo: number, hi: number): number`
  - `interface Gaze { headDeg: number; pupilX: number; pupilY: number; browLift: number }`
  - `gazeTarget(fx: number, fy: number): Gaze` — `fx`/`fy` are cursor position relative to stage center, clamped to `[-1, 1]`. `headDeg = fx*MAX_HEAD_DEG`, `pupilX = fx*MAX_PUPIL`, `pupilY = fy*MAX_PUPIL`, `browLift = max(0, -fy)*MAX_BROW`.
  - `jawOpenness(pressed: boolean, elapsedMs: number): number` — `0` when not pressed; otherwise `0.55 + 0.45*abs(sin(elapsedMs*YAP_SPEED))` (range `[0.55, 1]`).
  - Exported constants: `MAX_HEAD_DEG`, `MAX_PUPIL`, `MAX_BROW`.

- [ ] **Step 1: Write the failing test**

`src/interactives/handPuppet/puppet.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { clamp, gazeTarget, jawOpenness, MAX_HEAD_DEG, MAX_PUPIL, MAX_BROW } from './puppet';

describe('clamp', () => {
  it('clamps below, within, and above', () => {
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(clamp(0.3, -1, 1)).toBe(0.3);
    expect(clamp(5, -1, 1)).toBe(1);
  });
});

describe('gazeTarget', () => {
  it('is all zeros at center', () => {
    expect(gazeTarget(0, 0)).toEqual({ headDeg: 0, pupilX: 0, pupilY: 0, browLift: 0 });
  });

  it('looks right: positive head + pupilX, no brow lift', () => {
    const g = gazeTarget(1, 0);
    expect(g.headDeg).toBeCloseTo(MAX_HEAD_DEG);
    expect(g.pupilX).toBeCloseTo(MAX_PUPIL);
    expect(g.browLift).toBe(0);
  });

  it('looks up: negative pupilY and positive brow lift', () => {
    const g = gazeTarget(0, -1);
    expect(g.pupilY).toBeCloseTo(-MAX_PUPIL);
    expect(g.browLift).toBeCloseTo(MAX_BROW);
  });

  it('looks down: positive pupilY, no brow lift', () => {
    const g = gazeTarget(0, 1);
    expect(g.pupilY).toBeCloseTo(MAX_PUPIL);
    expect(g.browLift).toBe(0);
  });

  it('clamps out-of-range input to the [-1,1] result', () => {
    expect(gazeTarget(2, 2)).toEqual(gazeTarget(1, 1));
  });
});

describe('jawOpenness', () => {
  it('is 0 when not pressed', () => {
    expect(jawOpenness(false, 1234)).toBe(0);
  });

  it('stays within (0,1] while pressed', () => {
    for (const t of [0, 40, 90, 150, 300, 999]) {
      const v = jawOpenness(true, t);
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('flutters (varies across time samples)', () => {
    const a = jawOpenness(true, 30);
    const b = jawOpenness(true, 120);
    expect(a).not.toBeCloseTo(b);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- handPuppet/puppet`
Expected: FAIL — cannot resolve `./puppet`.

- [ ] **Step 3: Write minimal implementation**

`src/interactives/handPuppet/puppet.ts`:
```ts
export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export const MAX_HEAD_DEG = 12; // head tilt toward the cursor
export const MAX_PUPIL = 6;     // pupil travel in SVG units
export const MAX_BROW = 4;      // brow lift when looking up

const YAP_SPEED = 0.018; // rad per ms — flutter rate while talking

export interface Gaze {
  headDeg: number;
  pupilX: number;
  pupilY: number;
  browLift: number;
}

/**
 * Map a cursor position (relative to stage center, each axis ~[-1,1]) to the
 * puppet's gaze. Inputs are clamped so out-of-bounds pointers are safe.
 */
export function gazeTarget(fx: number, fy: number): Gaze {
  const cx = clamp(fx, -1, 1);
  const cy = clamp(fy, -1, 1);
  return {
    headDeg: cx * MAX_HEAD_DEG,
    pupilX: cx * MAX_PUPIL,
    pupilY: cy * MAX_PUPIL,
    browLift: Math.max(0, -cy) * MAX_BROW, // brows lift only when looking up
  };
}

/**
 * Jaw openness 0..1. Closed (0) when not pressed; a lively "yap" flutter in
 * [0.55, 1] while pressed. Deterministic in elapsedMs, so it is unit-testable.
 */
export function jawOpenness(pressed: boolean, elapsedMs: number): number {
  if (!pressed) return 0;
  return 0.55 + 0.45 * Math.abs(Math.sin(elapsedMs * YAP_SPEED));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- handPuppet/puppet`
Expected: PASS (10 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/handPuppet/puppet.ts src/interactives/handPuppet/puppet.test.ts
git commit -m "feat(hand-puppet): gaze + jaw mapping logic

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: HandPuppet SVG island + registry wiring (viewable in /lab)

**Files:**
- Create: `src/interactives/handPuppet/HandPuppet.tsx`
- Create: `src/interactives/handPuppet/handPuppet.module.css`
- Modify: `src/interactives/registry.ts`
- Modify: `src/components/Interactive.astro`

**Interfaces:**
- Consumes: `gazeTarget`, `jawOpenness` from `./puppet`.
- Produces: default export `HandPuppet`; `hand-puppet` registry entry; `Interactive.astro` branch rendering `<HandPuppet client:visible />`.

This task has no pure-logic unit test (SVG + pointer is verified manually).

- [ ] **Step 1: Create the stylesheet**

`src/interactives/handPuppet/handPuppet.module.css`:
```css
.stage {
  display: flex;
  justify-content: center;
  background: var(--ground);
  border: 2px solid var(--ink);
  padding: 1rem;
}
.svg {
  width: 100%;
  max-width: 340px;
  height: auto;
  display: block;
  touch-action: none;
  cursor: pointer;
}
.svg:focus-visible { outline: 3px solid var(--accent); }

.arch { fill: var(--ground); stroke: var(--ink); stroke-width: 3; }
.archTrim { fill: none; stroke: var(--accent-2); stroke-width: 2; opacity: 0.7; }
.body { fill: var(--accent); stroke: var(--ink); stroke-width: 3; }
.head { fill: var(--accent); stroke: var(--ink); stroke-width: 3; }
.jaw { fill: var(--accent); stroke: var(--ink); stroke-width: 3; }
.cavity { fill: var(--accent-2); }
.eyeWhite { fill: var(--ground); stroke: var(--ink); stroke-width: 2; }
.pupil { fill: var(--ink); }
.lid { fill: var(--accent); }
.brow { fill: var(--ink); }
.speak { stroke: var(--accent-2); stroke-width: 3; stroke-linecap: round; fill: none; }
```

- [ ] **Step 2: Create the component**

`src/interactives/handPuppet/HandPuppet.tsx`:
```tsx
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useSpring, useTransform, useReducedMotion } from 'motion/react';
import { gazeTarget, jawOpenness } from './puppet';
import styles from './handPuppet.module.css';

const MAX_JAW_DEG = 24; // fully-open jaw rotation
const LID_REST = 9;     // eyelid droop (px) when resting / blinking
const HEAD_SAG = 8;     // head drop (px) when resting
const SPRING = { stiffness: 220, damping: 18 };
const JAW_SPRING = { stiffness: 500, damping: 22 };

export default function HandPuppet() {
  const svgRef = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const [alive, setAlive] = useState(false);
  const [talking, setTalking] = useState(false);

  const headRot = useSpring(0, SPRING);
  const headY = useSpring(HEAD_SAG, SPRING);
  const pupilX = useSpring(0, SPRING);
  const pupilY = useSpring(0, SPRING);
  const browY = useSpring(0, SPRING);
  const jawRot = useSpring(0, JAW_SPRING);
  const lidY = useSpring(LID_REST, SPRING);

  // derived: mouth cavity fades in as the jaw opens; lids scale closed as they droop
  const cavityOpacity = useTransform(jawRot, [0, MAX_JAW_DEG], [0, 1]);
  const lidScale = useTransform(lidY, [0, LID_REST], [0, 1]);

  function wake() {
    setAlive(true);
    headY.set(0);
    lidY.set(0);
  }
  function rest() {
    setAlive(false);
    setTalking(false);
    headRot.set(0);
    headY.set(HEAD_SAG);
    lidY.set(LID_REST);
    jawRot.set(0);
    pupilX.set(0);
    pupilY.set(0);
    browY.set(0);
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const fx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const fy = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const g = gazeTarget(fx, fy);
    headRot.set(g.headDeg);
    pupilX.set(g.pupilX);
    pupilY.set(g.pupilY);
    browY.set(-g.browLift);
    if (!alive) wake(); // touch: first move wakes it
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    svgRef.current?.setPointerCapture(e.pointerId);
    wake();
    setTalking(true);
  }
  function endTalk() {
    setTalking(false);
    jawRot.set(0);
  }

  // jaw flutter while talking (fixed open under reduced motion)
  useEffect(() => {
    if (!talking) return;
    if (reduce) {
      jawRot.set(MAX_JAW_DEG * 0.8);
      return () => jawRot.set(0);
    }
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      jawRot.set(jawOpenness(true, now - start) * MAX_JAW_DEG);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [talking, reduce, jawRot]);

  // occasional idle blink while alive and quiet
  useEffect(() => {
    if (!alive || talking || reduce) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (cancelled) return;
        lidY.set(LID_REST);
        setTimeout(() => {
          if (!cancelled) lidY.set(0);
        }, 110);
        schedule();
      }, 2600 + Math.random() * 2600);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [alive, talking, reduce, lidY]);

  return (
    <div className={styles.stage}>
      <motion.svg
        ref={svgRef}
        className={styles.svg}
        viewBox="0 0 220 220"
        role="img"
        aria-label="A hand puppet — move to make it look around, press and hold to make it talk"
        tabIndex={0}
        onPointerEnter={wake}
        onPointerLeave={rest}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={endTalk}
        onPointerCancel={endTalk}
      >
        {/* church-window stage */}
        <path className={styles.arch} d="M34 210 L34 96 Q34 28 110 28 Q186 28 186 96 L186 210 Z" />
        <path className={styles.archTrim} d="M48 210 L48 98 Q48 44 110 44 Q172 44 172 98 L172 210" />

        {/* body / neck */}
        <path className={styles.body} d="M70 212 Q110 168 150 212 Z" />

        {/* head group: gaze tilt + rest sag, pivot at the neck */}
        <motion.g
          style={{ rotate: headRot, y: headY, transformBox: 'fill-box', transformOrigin: 'center bottom' }}
        >
          {/* mouth cavity revealed as the jaw opens */}
          <motion.ellipse cx={110} cy={128} rx={34} ry={20} className={styles.cavity} style={{ opacity: cavityOpacity }} />

          {/* lower jaw, hinged at the mouth line */}
          <motion.g style={{ rotate: jawRot, transformBox: 'fill-box', transformOrigin: 'center top' }}>
            <path className={styles.jaw} d="M72 128 Q110 124 148 128 Q150 150 110 156 Q70 150 72 128 Z" />
          </motion.g>

          {/* upper head (drawn over the jaw's top = the upper lip) */}
          <path className={styles.head} d="M70 128 Q60 70 110 64 Q160 70 150 128 Q110 120 70 128 Z" />

          {/* eyes + pupils */}
          <ellipse cx={92} cy={96} rx={13} ry={15} className={styles.eyeWhite} />
          <ellipse cx={128} cy={96} rx={13} ry={15} className={styles.eyeWhite} />
          <motion.circle cx={92} cy={98} r={5} className={styles.pupil} style={{ x: pupilX, y: pupilY }} />
          <motion.circle cx={128} cy={98} r={5} className={styles.pupil} style={{ x: pupilX, y: pupilY }} />

          {/* eyelids: closed when resting / blinking */}
          <motion.rect x={79} y={80} width={26} height={18} className={styles.lid} style={{ scaleY: lidScale, transformBox: 'fill-box', transformOrigin: 'top' }} />
          <motion.rect x={115} y={80} width={26} height={18} className={styles.lid} style={{ scaleY: lidScale, transformBox: 'fill-box', transformOrigin: 'top' }} />

          {/* brows lift when looking up */}
          <motion.g style={{ y: browY }}>
            <rect x={80} y={74} width={24} height={5} rx={2.5} className={styles.brow} />
            <rect x={116} y={74} width={24} height={5} rx={2.5} className={styles.brow} />
          </motion.g>

          {/* speaking lines while talking */}
          <motion.g className={styles.speak} animate={{ opacity: talking ? 1 : 0 }} transition={{ duration: 0.12 }}>
            <line x1={56} y1={120} x2={40} y2={113} />
            <line x1={56} y1={132} x2={38} y2={132} />
            <line x1={56} y1={144} x2={40} y2={151} />
            <line x1={164} y1={120} x2={180} y2={113} />
            <line x1={164} y1={132} x2={182} y2={132} />
            <line x1={164} y1={144} x2={180} y2={151} />
          </motion.g>
        </motion.g>
      </motion.svg>
    </div>
  );
}
```

- [ ] **Step 3: Add the registry entry**

In `src/interactives/registry.ts`, add a third entry to the `INTERACTIVES` array (after the `mural-wall` object):
```ts
  {
    key: 'hand-puppet',
    label: 'Hand Puppet',
    description: 'Move to make it look around; press and hold to make it talk.',
  },
```

- [ ] **Step 4: Wire the Interactive component**

In `src/components/Interactive.astro`, add the import to the frontmatter (after the `MuralWall` import):
```astro
import HandPuppet from '../interactives/handPuppet/HandPuppet.tsx';
```
And add a branch to the render block (between the `mural-wall` branch and the `else`):
```astro
  ) : name === 'hand-puppet' ? (
    <HandPuppet client:visible />
```
So the block reads:
```astro
{
  name === 'poster-pole' ? (
    <PosterPole client:visible />
  ) : name === 'mural-wall' ? (
    <MuralWall client:visible />
  ) : name === 'hand-puppet' ? (
    <HandPuppet client:visible />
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
Expected: PASS (existing registry test still passes; `hand-puppet` is additive).

- [ ] **Step 6: Manually verify in the browser**

Start the dev server:
```bash
npm run dev
```
Open `http://localhost:4321/bearisland-manual/lab/hand-puppet/` and confirm:
- The puppet rests (lids drooped, head slightly down) until the cursor enters the stage, then wakes.
- Moving the cursor makes the head + pupils follow it in both axes; brows lift when the cursor is high.
- Pressing and holding makes the mouth yap and the gold speaking lines appear; releasing closes the mouth and fades the lines. No sound.
- Leaving the stage returns it to rest; an occasional blink happens while alive and quiet.
- Dragging on touch does not scroll the page.

Stop the dev server when done.

- [ ] **Step 7: Commit**

```bash
git add src/interactives/handPuppet/HandPuppet.tsx src/interactives/handPuppet/handPuppet.module.css src/interactives/registry.ts src/components/Interactive.astro
git commit -m "feat(hand-puppet): SVG puppet island + registry wiring

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: Embed on the Admiral Church page + zine caption

**Files:**
- Rename + Modify: `src/content/manual/admiral-church.md` → `src/content/manual/admiral-church.mdx`
- Modify: `scripts/zine/interactives.json`

**Interfaces:**
- Consumes: the `hand-puppet` interactive (Task 2).
- Produces: the interactive embedded in the published page; a zine caption entry.

- [ ] **Step 1: Rename the page to .mdx**

```bash
git mv src/content/manual/admiral-church.md src/content/manual/admiral-church.mdx
```

- [ ] **Step 2: Add the import + embed**

In `src/content/manual/admiral-church.mdx`, add the import immediately after the closing frontmatter `---` line:
```mdx
import Interactive from '../../components/Interactive.astro';
```
Then, after the final paragraph (the one ending "You just have to unlock the door."), add:
```mdx

Here's a puppet for the empty stage. Move to make it look around — press and
hold to give it something to say.

<Interactive name="hand-puppet" />
```

- [ ] **Step 3: Add the zine caption**

In `scripts/zine/interactives.json`, add a `hand-puppet` entry alongside the existing ones. The full file should read:
```json
{
  "poster-pole": "The poster pole — type a message and put it up, then layer another over it.",
  "mural-wall": "The mural wall — roll bright pastel paint onto bare concrete and layer it up, just like California Ave SW.",
  "hand-puppet": "The hand puppet — move to make it look around, press and hold to make it talk: a voice for the reopened room."
}
```

- [ ] **Step 4: Verify build + full suite**

Run: `npm test`
Expected: PASS (all suites, including the new `handPuppet/puppet` tests).

Run: `npm run check`
Expected: 0 errors.

Run: `npm run build`
Expected: build completes; output includes `/admiral-church/index.html` and `/lab/hand-puppet/index.html`.

- [ ] **Step 5: Manually verify the page**

```bash
npm run dev
```
Open `http://localhost:4321/bearisland-manual/admiral-church/` and confirm the hand-puppet renders below the story text and behaves correctly. Stop the dev server.

- [ ] **Step 6: Commit**

```bash
git add src/content/manual/admiral-church.mdx scripts/zine/interactives.json
git commit -m "feat(content): embed hand-puppet on the Admiral Church page

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review

**Spec coverage:**
- SVG puppet in a church-window stage → Task 2 (arch + parts). ✓
- Gaze follows cursor X+Y (head, pupils, brow lift) → Task 1 `gazeTarget` + Task 2 springs. ✓
- Press-to-speak jaw yap → Task 1 `jawOpenness` + Task 2 rAF loop + `jawRot`. ✓
- Speaking lines while talking, no audio → Task 2 `.speak` group bound to `talking`; no audio anywhere. ✓
- Alive on stage / rest on leave + idle blink → Task 2 `wake`/`rest` + blink effect. ✓
- Pointer + touch, no scroll → Task 2 Pointer Events + `touch-action: none`. ✓
- Reduced motion (no flutter/blink, fixed jaw) → Task 2 `useReducedMotion` gating. ✓
- Church-era palette via tokens, no new color data → Task 2 CSS. ✓
- Registry / Interactive.astro / lab route / page embed / zine caption → Tasks 2 & 3. ✓
- Pure-logic unit tests → Task 1. ✓

**Placeholder scan:** No TBD/TODO; all code shown in full. ✓

**Type consistency:** `gazeTarget`/`jawOpenness`/`Gaze` and the constants `MAX_HEAD_DEG`/`MAX_PUPIL`/`MAX_BROW` defined in Task 1 are consumed with matching names/signatures in Task 2. The `hand-puppet` key is identical across registry, `Interactive.astro`, the page embed, and the zine caption. ✓
