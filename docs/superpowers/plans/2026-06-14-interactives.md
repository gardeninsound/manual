# Interactive Islands + Poster-Pole Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reusable inline-interactive "island" pattern to the manual and build the flagship poster-pole toy — type a message, tap the pole, slap it up as a layered riso poster.

**Architecture:** Pure, unit-tested logic modules (message clamp, placement math, treatment pick, caption) sit beside a React island (`PosterPole.tsx`) that composes them. An `Interactive.astro` slot maps a `name` string to the island and hydrates it with `client:visible`; a registry + `/lab/<key>/` sandbox routes let each interactive be prototyped standalone. The toy is embedded in a new MDX manual page.

**Tech Stack:** Astro 5 · React 19 islands (`@astrojs/react`, already installed) · Motion (`motion/react`) · MDX (`@astrojs/mdx`) · Vitest (node env, pure logic) · CSS Modules (Vite). All visuals via theme tokens (`var(--*)`); reduced-motion honored.

**Reference:** Spec at `docs/superpowers/specs/2026-06-14-interactives-design.md`. Foundation (Plan 1, live) provides the theme tokens, `BaseLayout`, content collection, `[...slug].astro` route, and `Prose`. Commits authored by `vlandham`; end messages with `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`. Run `npx tsc --noEmit`/`npm run check`, `npm test`, `npm run build` green before finishing.

**Conventions for this plan:**
- Pure logic lives in `.ts` files (node-testable, no React). The React island is verified in a real browser (Playwright), not unit-tested — same split as Plan 1. No new test deps.
- Interactives read only `var(--*)` tokens; never hardcode color/font.
- Tests live next to source and match the vitest glob `src/**/*.test.{ts,tsx}`.

---

## File structure (created by this plan)

- `src/interactives/posterPole/posters.ts` (+ `.test.ts`) — `Treatment` type, `SUGGESTIONS`, `TREATMENTS`
- `src/interactives/posterPole/message.ts` (+ `.test.ts`) — `clampMessage`, `isPostable`, `MESSAGE_LIMIT`
- `src/interactives/posterPole/placement.ts` (+ `.test.ts`) — `placePoster`, `Placement`
- `src/interactives/posterPole/treatment.ts` (+ `.test.ts`) — `pickTreatment`
- `src/interactives/posterPole/captions.ts` (+ `.test.ts`) — `captionForCount`, `CAPTIONS`
- `src/interactives/posterPole/PosterPole.tsx` — the React island
- `src/interactives/posterPole/posterPole.module.css` — scoped styles (tokens only)
- `src/interactives/registry.ts` (+ `.test.ts`) — `InteractiveMeta`, `INTERACTIVES`
- `src/components/Interactive.astro` — MDX slot: name → island (`client:visible`) + fallback
- `src/pages/lab/[key].astro`, `src/pages/lab/index.astro` — experiments sandbox
- `src/content/manual/02-poster-era.mdx` — manual page embedding the interactive

---

## Task 1: Poster data — suggestions & treatments

**Files:**
- Create: `src/interactives/posterPole/posters.ts`
- Test: `src/interactives/posterPole/posters.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { SUGGESTIONS, TREATMENTS, type Treatment } from './posters';

const MESSAGE_LIMIT = 28; // mirrors message.ts (Task 2); inlined to keep Task 1 self-contained
const TONES = ['accent', 'accent-2', 'ink'];
const FONTS = ['display', 'mono'];

describe('posters data', () => {
  it('has non-empty suggestions, each within the message limit', () => {
    expect(SUGGESTIONS.length).toBeGreaterThan(0);
    for (const s of SUGGESTIONS) {
      expect(s.trim().length).toBeGreaterThan(0);
      expect(s.length).toBeLessThanOrEqual(MESSAGE_LIMIT);
    }
  });

  it('includes the requested starting phrases', () => {
    expect(SUGGESTIONS).toEqual(
      expect.arrayContaining(['glad you are here', 'look!', 'around town']),
    );
  });

  it('has at least one treatment, all with valid tone + font', () => {
    expect(TREATMENTS.length).toBeGreaterThan(0);
    for (const t of TREATMENTS as Treatment[]) {
      expect(TONES).toContain(t.tone);
      expect(FONTS).toContain(t.font);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/posterPole/posters.test.ts`
Expected: FAIL — cannot resolve `./posters`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/posterPole/posters.ts
export interface Treatment {
  tone: 'accent' | 'accent-2' | 'ink';
  font: 'display' | 'mono';
}

/** Starting/example phrases: seed the input and power the suggestion chips. */
export const SUGGESTIONS: string[] = [
  'glad you are here',
  'look!',
  'around town',
  'proof you exist',
  'who lives here?',
  'make a duck',
];

/** Visual styles a posted poster can take, for variety. */
export const TREATMENTS: Treatment[] = [
  { tone: 'accent', font: 'display' },
  { tone: 'accent-2', font: 'mono' },
  { tone: 'ink', font: 'display' },
  { tone: 'accent-2', font: 'display' },
  { tone: 'accent', font: 'mono' },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/posterPole/posters.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/posterPole/posters.ts src/interactives/posterPole/posters.test.ts
git commit -m "feat(interactive): poster suggestions + visual treatments data"
```

---

## Task 2: Message clamp & postable check

**Files:**
- Create: `src/interactives/posterPole/message.ts`
- Test: `src/interactives/posterPole/message.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { clampMessage, isPostable, MESSAGE_LIMIT } from './message';

describe('clampMessage', () => {
  it('truncates to the limit', () => {
    const long = 'x'.repeat(MESSAGE_LIMIT + 20);
    expect(clampMessage(long).length).toBe(MESSAGE_LIMIT);
  });

  it('leaves short text unchanged', () => {
    expect(clampMessage('look!')).toBe('look!');
  });

  it('respects a custom limit', () => {
    expect(clampMessage('hello world', 5)).toBe('hello');
  });
});

describe('isPostable', () => {
  it('is false for empty or whitespace-only text', () => {
    expect(isPostable('')).toBe(false);
    expect(isPostable('   ')).toBe(false);
  });

  it('is true for real text', () => {
    expect(isPostable('hi')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/posterPole/message.test.ts`
Expected: FAIL — cannot resolve `./message`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/posterPole/message.ts
export const MESSAGE_LIMIT = 28;

/** Truncate the raw input to the character limit (preserve the user's words). */
export function clampMessage(raw: string, limit: number = MESSAGE_LIMIT): string {
  return raw.slice(0, limit);
}

/** A message is postable when it has at least one non-whitespace character. */
export function isPostable(text: string): boolean {
  return text.trim().length > 0;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/posterPole/message.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/posterPole/message.ts src/interactives/posterPole/message.test.ts
git commit -m "feat(interactive): message clamp + postable check"
```

---

## Task 3: Placement math

**Files:**
- Create: `src/interactives/posterPole/placement.ts`
- Test: `src/interactives/posterPole/placement.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { placePoster } from './placement';

describe('placePoster', () => {
  it('clamps angle to within ±8 degrees', () => {
    expect(placePoster({ clickYFraction: 0.5, rng: () => 1 }).angleDeg).toBeCloseTo(8);
    expect(placePoster({ clickYFraction: 0.5, rng: () => 0 }).angleDeg).toBeCloseTo(-8);
  });

  it('centers x and zeroes angle when rng is 0.5', () => {
    const p = placePoster({ clickYFraction: 0.5, rng: () => 0.5 });
    expect(p.xPct).toBeCloseTo(50);
    expect(p.angleDeg).toBeCloseTo(0);
  });

  it('clamps yPct to the pole bounds (2..98)', () => {
    expect(placePoster({ clickYFraction: 2, rng: () => 0.5 }).yPct).toBe(98);
    expect(placePoster({ clickYFraction: -1, rng: () => 0.5 }).yPct).toBe(2);
  });

  it('keeps xPct within 10..90', () => {
    const lo = placePoster({ clickYFraction: 0.5, rng: () => 0 }).xPct;
    const hi = placePoster({ clickYFraction: 0.5, rng: () => 1 }).xPct;
    expect(lo).toBeGreaterThanOrEqual(10);
    expect(hi).toBeLessThanOrEqual(90);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/posterPole/placement.test.ts`
Expected: FAIL — cannot resolve `./placement`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/posterPole/placement.ts
export interface Placement {
  xPct: number; // horizontal position within the pole stage (10..90)
  yPct: number; // vertical position within the pole stage (2..98)
  angleDeg: number; // poster rotation (-8..8)
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Compute a clamped position + jaunty angle for a poster from a tap point.
 * `rng` is injected (Math.random at runtime) so tests are deterministic.
 */
export function placePoster(input: { clickYFraction: number; rng: () => number }): Placement {
  const { clickYFraction, rng } = input;
  const yPct = clamp(clickYFraction * 100, 2, 98);
  const xJitter = (rng() * 2 - 1) * 12; // ±12% around center
  const xPct = clamp(50 + xJitter, 10, 90);
  const angleDeg = (rng() * 2 - 1) * 8; // ±8°
  return { xPct, yPct, angleDeg };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/posterPole/placement.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/posterPole/placement.ts src/interactives/posterPole/placement.test.ts
git commit -m "feat(interactive): poster placement math"
```

---

## Task 4: Treatment selection

**Files:**
- Create: `src/interactives/posterPole/treatment.ts`
- Test: `src/interactives/posterPole/treatment.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { pickTreatment } from './treatment';
import { TREATMENTS } from './posters';

describe('pickTreatment', () => {
  it('returns the first treatment for rng 0', () => {
    expect(pickTreatment(() => 0)).toEqual(TREATMENTS[0]);
  });

  it('returns the last treatment for rng 1 (no out-of-bounds)', () => {
    expect(pickTreatment(() => 1)).toEqual(TREATMENTS[TREATMENTS.length - 1]);
  });

  it('always returns a member of TREATMENTS', () => {
    for (const r of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
      expect(TREATMENTS).toContainEqual(pickTreatment(() => r));
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/posterPole/treatment.test.ts`
Expected: FAIL — cannot resolve `./treatment`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/posterPole/treatment.ts
import { TREATMENTS, type Treatment } from './posters';

/** Pick a visual treatment from TREATMENTS using an injected RNG. */
export function pickTreatment(rng: () => number): Treatment {
  const i = Math.floor(rng() * TREATMENTS.length);
  const idx = Math.min(i, TREATMENTS.length - 1); // guard rng() === 1
  return TREATMENTS[idx];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/posterPole/treatment.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/posterPole/treatment.ts src/interactives/posterPole/treatment.test.ts
git commit -m "feat(interactive): poster treatment selection"
```

---

## Task 5: Rotating caption

**Files:**
- Create: `src/interactives/posterPole/captions.ts`
- Test: `src/interactives/posterPole/captions.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { captionForCount, CAPTIONS } from './captions';

describe('captionForCount', () => {
  it('returns the first caption at 0 and for negatives', () => {
    expect(captionForCount(0)).toBe(CAPTIONS[0]);
    expect(captionForCount(-5)).toBe(CAPTIONS[0]);
  });

  it('advances every 3 posts', () => {
    expect(captionForCount(3)).toBe(CAPTIONS[1]);
    expect(captionForCount(6)).toBe(CAPTIONS[2]);
  });

  it('wraps around and never throws for large n', () => {
    const wrapped = captionForCount(3 * CAPTIONS.length);
    expect(wrapped).toBe(CAPTIONS[0]);
    expect(CAPTIONS).toContain(captionForCount(99999));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/posterPole/captions.test.ts`
Expected: FAIL — cannot resolve `./captions`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/posterPole/captions.ts
export const CAPTIONS: string[] = [
  'proof you exist',
  'old messages, new backdrop',
  'skin in the game',
  'it makes me feel like i live in a neighborhood',
];

/** Pick a caption from the post count: advances every 3 posts, wraps around. */
export function captionForCount(n: number): string {
  if (n <= 0) return CAPTIONS[0];
  const idx = Math.floor(n / 3) % CAPTIONS.length;
  return CAPTIONS[idx];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/posterPole/captions.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/interactives/posterPole/captions.ts src/interactives/posterPole/captions.test.ts
git commit -m "feat(interactive): rotating caption logic"
```

---

## Task 6: PosterPole React island + styles

**Files:**
- Create: `src/interactives/posterPole/PosterPole.tsx`
- Create: `src/interactives/posterPole/posterPole.module.css`

No unit test (React island) — verified via build + browser. The component composes the pure logic from Tasks 1–5.

- [ ] **Step 1: Create `src/interactives/posterPole/posterPole.module.css`**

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
.controls { display: grid; gap: 0.6rem; }
.field { display: flex; align-items: center; gap: 0.5rem; }
.label {
  font-size: var(--text-step--1);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ink-2);
}
.input {
  flex: 1;
  font-family: var(--font-mono);
  font-size: var(--text-step-0);
  padding: 0.4rem 0.6rem;
  border: 2px solid var(--ink);
  background: var(--ground);
  color: var(--ink);
}
.counter { font-size: var(--text-step--1); color: var(--ink-2); min-width: 2ch; text-align: right; }
.chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.chip {
  font-family: var(--font-mono);
  font-size: var(--text-step--1);
  text-transform: lowercase;
  border: 1px solid var(--ink-2);
  background: transparent;
  color: var(--ink);
  padding: 0.2rem 0.5rem;
  cursor: pointer;
}
.chip:hover { border-color: var(--accent); color: var(--accent); }
.poleWrap { display: flex; justify-content: center; }
.pole {
  position: relative;
  width: 100%;
  max-width: 360px;
  height: 420px;
  cursor: crosshair;
  isolation: isolate;
  background: linear-gradient(var(--ink-2), var(--ink-2)) center / 14px 100% no-repeat;
}
.pole:focus-visible { outline: 3px solid var(--accent); }
.posterAnchor { position: absolute; transform: translate(-50%, -50%); }
.poster {
  padding: 0.45rem 0.65rem;
  max-width: 160px;
  font-size: var(--text-step-0);
  line-height: 1.05;
  text-transform: uppercase;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.25);
  mix-blend-mode: var(--blend);
  word-break: break-word;
}
.footer { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.count { font-weight: 700; }
.caption { color: var(--ink-2); font-style: italic; flex: 1; min-width: 12ch; }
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

- [ ] **Step 2: Create `src/interactives/posterPole/PosterPole.tsx`**

```tsx
import { useState, useRef, useEffect, type MouseEvent, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { clampMessage, isPostable, MESSAGE_LIMIT } from './message';
import { placePoster } from './placement';
import { pickTreatment } from './treatment';
import { captionForCount } from './captions';
import { SUGGESTIONS, type Treatment } from './posters';
import styles from './posterPole.module.css';

const MAX_NODES = 80;

interface Placed {
  id: number;
  text: string;
  treatment: Treatment;
  xPct: number;
  yPct: number;
  angleDeg: number;
}

const TONE_VAR: Record<Treatment['tone'], string> = {
  accent: 'var(--accent)',
  'accent-2': 'var(--accent-2)',
  ink: 'var(--ink)',
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export default function PosterPole() {
  const [text, setText] = useState(SUGGESTIONS[0]);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [count, setCount] = useState(0);
  const idRef = useRef(0);
  const poleRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const postable = isPostable(text);

  function placeAt(clickYFraction: number) {
    if (!postable) return;
    const { xPct, yPct, angleDeg } = placePoster({ clickYFraction, rng: Math.random });
    const treatment = pickTreatment(Math.random);
    const poster: Placed = {
      id: idRef.current++,
      text: clampMessage(text),
      treatment,
      xPct,
      yPct,
      angleDeg,
    };
    setPlaced((prev) => [...prev, poster].slice(-MAX_NODES));
    setCount((c) => c + 1);
  }

  function handlePoleClick(e: MouseEvent<HTMLDivElement>) {
    const el = poleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    placeAt((e.clientY - rect.top) / rect.height);
  }

  function handlePoleKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      placeAt(0.5);
    }
  }

  function reset() {
    setPlaced([]);
    setCount(0);
  }

  return (
    <div className={styles.stage}>
      <div className={styles.controls}>
        <label className={styles.field}>
          <span className={styles.label}>Your message</span>
          <input
            className={styles.input}
            value={text}
            maxLength={MESSAGE_LIMIT}
            onChange={(e) => setText(clampMessage(e.target.value))}
            placeholder="say something…"
          />
          <span className={styles.counter} aria-label="characters left">
            {MESSAGE_LIMIT - text.length}
          </span>
        </label>
        <div className={styles.chips}>
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className={styles.chip} onClick={() => setText(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.poleWrap}>
        <div
          ref={poleRef}
          className={styles.pole}
          onClick={handlePoleClick}
          onKeyDown={handlePoleKey}
          role="button"
          tabIndex={0}
          aria-label="Tap the pole to put your poster up"
        >
          {placed.map((p) => (
            <div
              key={p.id}
              className={styles.posterAnchor}
              style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
            >
              <motion.div
                className={styles.poster}
                style={{
                  background: TONE_VAR[p.treatment.tone],
                  color: 'var(--ground)',
                  fontFamily: p.treatment.font === 'display' ? 'var(--font-display)' : 'var(--font-mono)',
                }}
                initial={reduced ? false : { scale: 1.3, opacity: 0, rotate: p.angleDeg }}
                animate={{ scale: 1, opacity: 1, rotate: p.angleDeg }}
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 18 }}
              >
                {p.text}
              </motion.div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.count}>{count} posters up</span>
        <span className={styles.caption}>{captionForCount(count)}</span>
        <button type="button" className={styles.reset} onClick={reset}>
          scrape it down
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify build + type-check**

Run: `npm run check`
Expected: 0 errors. (Confirms the island composes the logic modules with correct types and the CSS-module import resolves.)
Run: `npm run build`
Expected: green. (The island has no page referencing it yet — that comes in Tasks 7–9 — so it only needs to type-check and build.)

- [ ] **Step 4: Commit**

```bash
git add src/interactives/posterPole/PosterPole.tsx src/interactives/posterPole/posterPole.module.css
git commit -m "feat(interactive): PosterPole React island + scoped styles"
```

---

## Task 7: Registry + Interactive.astro slot

**Files:**
- Create: `src/interactives/registry.ts`
- Test: `src/interactives/registry.test.ts`
- Create: `src/components/Interactive.astro`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { INTERACTIVES } from './registry';

describe('interactives registry', () => {
  it('has at least the poster-pole entry', () => {
    expect(INTERACTIVES.some((i) => i.key === 'poster-pole')).toBe(true);
  });

  it('has unique keys and a label + description for each', () => {
    const keys = INTERACTIVES.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const i of INTERACTIVES) {
      expect(i.label.length).toBeGreaterThan(0);
      expect(i.description.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/interactives/registry.test.ts`
Expected: FAIL — cannot resolve `./registry`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/interactives/registry.ts
export interface InteractiveMeta {
  key: string;
  label: string;
  description: string;
}

/** Metadata for every embeddable interactive. `key` is the <Interactive name>. */
export const INTERACTIVES: InteractiveMeta[] = [
  {
    key: 'poster-pole',
    label: 'Poster Pole',
    description: 'Type a message and slap it on the pole.',
  },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/interactives/registry.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Create `src/components/Interactive.astro`**

```astro
---
import PosterPole from '../interactives/posterPole/PosterPole.tsx';

interface Props {
  name: string;
}
const { name } = Astro.props;
---
{
  name === 'poster-pole' ? (
    <PosterPole client:visible />
  ) : (
    <div class="interactive-unknown">Unknown interactive: {name}</div>
  )
}

<style>
  .interactive-unknown {
    border: 2px dashed var(--stamp);
    color: var(--stamp);
    font-family: var(--font-mono);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 1rem;
    text-align: center;
  }
</style>
```

- [ ] **Step 6: Verify**

Run: `npm run check` → 0 errors. Run: `npm run build` → green. (Still no page uses it; this confirms the slot + island wire up and type-check.)

- [ ] **Step 7: Commit**

```bash
git add src/interactives/registry.ts src/interactives/registry.test.ts src/components/Interactive.astro
git commit -m "feat(interactive): registry + Interactive.astro slot with fallback"
```

---

## Task 8: Experiments sandbox (/lab)

**Files:**
- Create: `src/pages/lab/index.astro`
- Create: `src/pages/lab/[key].astro`

- [ ] **Step 1: Create `src/pages/lab/[key].astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import Interactive from '../../components/Interactive.astro';
import { INTERACTIVES, type InteractiveMeta } from '../../interactives/registry';

export function getStaticPaths() {
  return INTERACTIVES.map((meta) => ({ params: { key: meta.key }, props: { meta } }));
}

interface Props { meta: InteractiveMeta }
const { meta } = Astro.props;
const base = import.meta.env.BASE_URL;
---
<BaseLayout title={`Lab · ${meta.label}`}>
  <main class="lab">
    <p class="kicker">Lab · {meta.key}</p>
    <h1>{meta.label}</h1>
    <p class="desc">{meta.description}</p>
    <Interactive name={meta.key} />
    <p class="back"><a href={`${base}lab/`}>← all experiments</a></p>
  </main>
</BaseLayout>

<style>
  .lab { max-width: 760px; margin: 0 auto; padding: 3rem 1.5rem; }
  .kicker {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    text-transform: uppercase;
    letter-spacing: 0.18em;
    color: var(--ink-2);
  }
  .lab h1 { font-family: var(--font-display); font-size: var(--text-step-3); margin: 0.3rem 0 0.5rem; }
  .desc { color: var(--ink-2); margin-bottom: 1.5rem; }
  .back { margin-top: 1.5rem; font-family: var(--font-mono); font-size: var(--text-step--1); }
  .back a { color: var(--ink); }
  .back a:hover { color: var(--accent); }
</style>
```

- [ ] **Step 2: Create `src/pages/lab/index.astro`**

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import { INTERACTIVES } from '../../interactives/registry';
const base = import.meta.env.BASE_URL;
---
<BaseLayout title="Lab · Experiments">
  <main class="lab">
    <p class="kicker">Lab</p>
    <h1>Experiments</h1>
    <ul class="list">
      {INTERACTIVES.map((i) => (
        <li>
          <a href={`${base}lab/${i.key}/`}>{i.label}</a>
          <span class="desc">{i.description}</span>
        </li>
      ))}
    </ul>
  </main>
</BaseLayout>

<style>
  .lab { max-width: 760px; margin: 0 auto; padding: 3rem 1.5rem; }
  .kicker {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    text-transform: uppercase;
    letter-spacing: 0.18em;
    color: var(--ink-2);
  }
  .lab h1 { font-family: var(--font-display); font-size: var(--text-step-3); margin: 0.3rem 0 1rem; }
  .list { list-style: none; padding: 0; display: grid; gap: 0.75rem; }
  .list li { border-top: 1px solid var(--ink-2); padding-top: 0.5rem; }
  .list a { font-family: var(--font-display); font-size: var(--text-step-1); color: var(--ink); text-decoration: none; }
  .list a:hover { color: var(--accent); }
  .desc { display: block; font-family: var(--font-mono); font-size: var(--text-step--1); color: var(--ink-2); }
</style>
```

- [ ] **Step 3: Verify the sandbox builds and renders the island**

Run: `npm run build`
Expected: green; `dist/lab/index.html` and `dist/lab/poster-pole/index.html` exist. Inspect `dist/lab/poster-pole/index.html` and confirm the poster-pole markup is server-rendered (e.g., the "Your message" label, the suggestion chips text like "glad you are here", and a "scrape it down" button are present in the HTML — Astro SSRs the island before hydration). Report what you find.

- [ ] **Step 4: Commit**

```bash
git add src/pages/lab/index.astro "src/pages/lab/[key].astro"
git commit -m "feat(interactive): /lab experiments sandbox"
```

---

## Task 9: Embed in a Poster-Era MDX page

**Files:**
- Create: `src/content/manual/02-poster-era.mdx`

- [ ] **Step 1: Create `src/content/manual/02-poster-era.mdx`**

```mdx
---
title: "The Poster Era"
chapter: "History"
order: 2
era: poster
type: story
tags: ["posters", "history", "2016"]
summary: "Where it started — opaque messages on poles and walls around the neighborhood, layered over time."
---
import Interactive from '../../components/Interactive.astro';

From 2016 until the world shut its doors in 2020, the work lived on poles and
walls around West Seattle. Opaque messages. A single word. A reference only some
would catch. Different corners took on different vibes — and old posters became
the backdrop for the next ones, the message getting layered and re-layered over
time.

Try it. Type something and put it up. Then put up another.

<Interactive name="poster-pole" />

Nobody asked permission. That's the point — a porous, public message that says,
quietly: someone was here, and you can be too.
```

- [ ] **Step 2: Verify end-to-end (build + content sync + route)**

Run: `npm run build`
Expected: green; content syncs with no Zod errors; `dist/02-poster-era/index.html` exists. Inspect it and confirm: the page title "The Poster Era", the prose, the embedded poster-pole markup (input + chips + "scrape it down"), and that the TOC now lists three history/intro pages in order (mandate → poster-era → bills). Report findings.
Run: `npm run check` and `npm test` → both green.

- [ ] **Step 3: Commit**

```bash
git add src/content/manual/02-poster-era.mdx
git commit -m "feat(content): Poster Era page embedding the poster-pole interactive"
```

---

## Done criteria

- `npm run check`, `npm test`, `npm run build` all green; new pure-logic tests pass (posters, message, placement, treatment, captions, registry).
- `<Interactive name="poster-pole" />` renders inside the MDX page and on `/lab/poster-pole/`; an unknown name shows the dashed fallback.
- In a real browser (controller-verified): typing respects the 28-char limit; a suggestion chip fills the input; tapping the pole adds a poster carrying that text at the tap height with a jaunty angle; posters layer over one another; the counter increments; the caption rotates; "scrape it down" clears; reduced-motion renders posters without the slap animation.
- The island ships zero JS until scrolled into view (`client:visible`).
- Deploys via the existing Pages workflow (push to `main`).

## Not in this plan (future)
- The "Bill" loop and mural-layering interactives (reuse this architecture + registry).
- Real poster photos / the `sharp` image + riso-dither pipeline.
- Persistence, sharing/export, audio.
