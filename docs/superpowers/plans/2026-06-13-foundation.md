# Foundation & First Pages — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a working, deployable multi-page "Manual for Public Propaganda" rendered from markdown, with an isolated swappable theme-token layer, chapter navigation, core type primitives, a browser-print stylesheet, and GitHub Pages deploy.

**Architecture:** Astro (static output) renders markdown/MDX content collections into per-page routes. All look-and-feel lives in an isolated `src/theme/` token layer (pure functions emit CSS custom properties; components read only `var(--*)` and Tailwind utilities mapped to those tokens). Navigation order and prev/next come from pure, unit-tested helpers. The same content prints cleanly via a `@media print` stylesheet (zine ladder rung 1).

**Tech Stack:** Astro 5 · React 19 islands (`@astrojs/react`) · MDX (`@astrojs/mdx`) · Tailwind v4 (`@tailwindcss/vite`) · Fontsource (self-hosted fonts) · Vitest (pure-logic tests) · GitHub Pages via Actions.

**Reference:** Spec at `docs/superpowers/specs/2026-06-13-technical-foundation-design.md`. Sibling project to mine patterns from: `/Users/jvallandingham/code/js/bear_island` (Tailwind theme via CSS vars, Vitest setup, deploy workflow).

**Conventions for this plan:**
- Commit author is `vlandham` (already configured: `git config user.name "vlandham"`).
- Run `npx tsc --noEmit`, `npm test`, and `npm run build` green before each commit where applicable.
- Tests cover **pure logic** (theme/era/css-var/nav helpers, content invariants). Visual/layout is verified in a real browser, not asserted in unit tests.

---

## File structure (created by this plan)

- `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts` — project config
- `src/styles/global.css` — Tailwind import + `@theme` token→utility mapping + base layer
- `src/styles/print.css` — `@media print` zine stylesheet
- `src/theme/cssVars.ts` (+ `.test.ts`) — serialize a vars object to a `style` string
- `src/theme/themes.ts` (+ `.test.ts`) — `ThemeName`, `ThemeTokens`, presets, `themeVars()`
- `src/theme/eras.ts` (+ `.test.ts`) — `Era`, era palettes, `eraVars()`
- `src/content.config.ts` — content collection + Zod frontmatter schema
- `src/content/manual/*.md` — real manual pages authored from the mandate
- `src/content/nav.ts` (+ `.test.ts`) — `buildToc()`, `adjacent()` pure helpers
- `src/layouts/BaseLayout.astro` — `<html>`/`<head>`, fonts, global css, default theme vars
- `src/layouts/ManualPage.astro` — page chrome: TOC nav, era vars, prev/next, print button
- `src/components/Toc.astro` — chapter list navigation
- `src/components/primitives/Prose.astro`, `PullQuote.astro`, `StampMark.astro` — token-driven primitives
- `src/pages/index.astro` — landing + table of contents
- `src/pages/[...slug].astro` — per-page route
- `.github/workflows/deploy.yml` — build + deploy to GitHub Pages
- `README.md` — develop/build/deploy notes

---

## Task 1: Scaffold the Astro project

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.nvmrc`
- Create: `src/pages/index.astro` (temporary placeholder, replaced in Task 9)

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "propaganda-manual",
  "type": "module",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "astro": "astro",
    "test": "vitest run",
    "test:watch": "vitest",
    "check": "astro check && tsc --noEmit"
  },
  "dependencies": {
    "astro": "^5.6.0",
    "@astrojs/react": "^4.2.0",
    "@astrojs/mdx": "^4.2.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "motion": "^12.0.0",
    "tailwindcss": "^4.0.0",
    "@tailwindcss/vite": "^4.0.0",
    "@fontsource/archivo-black": "^5.1.0",
    "@fontsource/oswald": "^5.1.0",
    "@fontsource/space-mono": "^5.1.0",
    "@fontsource/spectral": "^5.1.0"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.4",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.7.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Create `astro.config.mjs`**

Adjust `site` later if a custom domain is used. `base` must match the GitHub repo name (`propaganda-manual`).

```js
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://vlandham.github.io',
  base: '/propaganda-manual/',
  integrations: [react(), mdx()],
  vite: { plugins: [tailwindcss()] },
});
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "node_modules"],
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react"
  }
}
```

- [ ] **Step 4: Create `vitest.config.ts`** (pure-logic tests, node env)

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
```

- [ ] **Step 5: Create `.nvmrc`**

```
20
```

- [ ] **Step 6: Create a temporary `src/pages/index.astro`** (replaced in Task 9)

```astro
---
---
<html lang="en">
  <head><meta charset="utf-8" /><title>Manual for Public Propaganda</title></head>
  <body><h1>Manual for Public Propaganda</h1></body>
</html>
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`
Expected: completes without errors; `node_modules/` populated.

- [ ] **Step 8: Verify the dev server boots**

Run: `npm run build`
Expected: build succeeds, emits `dist/` with an `index.html`. (Build is a more reliable CI-friendly check than starting the dev server.)

- [ ] **Step 9: Verify the test runner works** (no tests yet → passes with "no test files")

Run: `npm test`
Expected: Vitest exits 0 with "No test files found" (acceptable at this stage).

- [ ] **Step 10: Commit**

```bash
git add package.json package-lock.json astro.config.mjs tsconfig.json vitest.config.ts .nvmrc src/pages/index.astro
git commit -m "chore: scaffold Astro + React + Tailwind v4 + Vitest"
```

---

## Task 2: `cssVars()` — serialize CSS custom properties

**Files:**
- Create: `src/theme/cssVars.ts`
- Test: `src/theme/cssVars.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { cssVars } from './cssVars';

describe('cssVars', () => {
  it('serializes a vars object to a style string', () => {
    expect(cssVars({ '--ink': '#111', '--ground': '#fff' })).toBe('--ink:#111;--ground:#fff');
  });

  it('returns an empty string for no vars', () => {
    expect(cssVars({})).toBe('');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/theme/cssVars.test.ts`
Expected: FAIL — cannot find module `./cssVars`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/theme/cssVars.ts
/** Serialize a map of CSS custom properties into an inline `style` string. */
export function cssVars(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/theme/cssVars.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/theme/cssVars.ts src/theme/cssVars.test.ts
git commit -m "feat(theme): cssVars() serializer for custom properties"
```

---

## Task 3: Theme tokens & presets

**Files:**
- Create: `src/theme/themes.ts`
- Test: `src/theme/themes.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { themes, themeVars, DEFAULT_THEME, type ThemeName } from './themes';

const ALL: ThemeName[] = ['agitprop', 'defaced'];

describe('themes', () => {
  it('default theme is agitprop', () => {
    expect(DEFAULT_THEME).toBe('agitprop');
  });

  it('themeVars emits the agitprop accent', () => {
    expect(themeVars('agitprop')['--accent']).toBe('#e4002b');
  });

  it('every theme defines the same set of variable keys', () => {
    const keysFor = (n: ThemeName) => Object.keys(themeVars(n)).sort();
    const base = keysFor('agitprop');
    for (const name of ALL) {
      expect(keysFor(name)).toEqual(base);
    }
  });

  it('every theme is present in the themes record', () => {
    for (const name of ALL) {
      expect(themes[name]).toBeDefined();
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/theme/themes.test.ts`
Expected: FAIL — cannot find module `./themes`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/theme/themes.ts
export type ThemeName = 'agitprop' | 'defaced';

export interface ThemeTokens {
  ground: string;
  ink: string;
  ink2: string;
  accent: string;
  accent2: string;
  stamp: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  paperTexture: '0' | '1';
  blend: 'normal' | 'multiply';
  radius: string;
  stampOpacity: string;
}

const DISPLAY = "'Archivo Black', system-ui, sans-serif";
const BODY = "'Spectral', Georgia, serif";
const MONO = "'Space Mono', ui-monospace, monospace";

export const themes: Record<ThemeName, ThemeTokens> = {
  // v1 default: high-contrast agitprop ("official document being defaced")
  agitprop: {
    ground: '#f4efe6',
    ink: '#111111',
    ink2: '#5b5b5b',
    accent: '#e4002b',
    accent2: '#0a3bd6',
    stamp: '#c0392b',
    fontDisplay: DISPLAY,
    fontBody: BODY,
    fontMono: MONO,
    paperTexture: '0',
    blend: 'multiply',
    radius: '0px',
    stampOpacity: '0.85',
  },
  // Alternate preset proving swappability: manila "defaced document".
  defaced: {
    ground: '#e7dcc4',
    ink: '#1a1a1a',
    ink2: '#6b5b3e',
    accent: '#0a3bd6',
    accent2: '#ff2d8b',
    stamp: '#c0392b',
    fontDisplay: DISPLAY,
    fontBody: BODY,
    fontMono: MONO,
    paperTexture: '1',
    blend: 'multiply',
    radius: '0px',
    stampOpacity: '0.85',
  },
};

export const DEFAULT_THEME: ThemeName = 'agitprop';

/** Map a theme's tokens to CSS custom properties. */
export function themeVars(name: ThemeName): Record<string, string> {
  const t = themes[name];
  return {
    '--ground': t.ground,
    '--ink': t.ink,
    '--ink-2': t.ink2,
    '--accent': t.accent,
    '--accent-2': t.accent2,
    '--stamp': t.stamp,
    '--font-display': t.fontDisplay,
    '--font-body': t.fontBody,
    '--font-mono': t.fontMono,
    '--paper-texture': t.paperTexture,
    '--blend': t.blend,
    '--radius': t.radius,
    '--stamp-opacity': t.stampOpacity,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/theme/themes.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/theme/themes.ts src/theme/themes.test.ts
git commit -m "feat(theme): theme tokens + agitprop/defaced presets + themeVars()"
```

---

## Task 4: Per-era palette overrides

**Files:**
- Create: `src/theme/eras.ts`
- Test: `src/theme/eras.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { eraVars, ERAS, type Era } from './eras';

describe('eras', () => {
  it('exposes the four eras', () => {
    expect(ERAS).toEqual(['poster', 'land-use', 'mural', 'church']);
  });

  it('eraVars overrides only ground/ink/accent/accent-2', () => {
    expect(Object.keys(eraVars('mural')).sort()).toEqual(
      ['--accent', '--accent-2', '--ground', '--ink'].sort(),
    );
  });

  it('each era yields a distinct accent', () => {
    const accents = ERAS.map((e: Era) => eraVars(e)['--accent']);
    expect(new Set(accents).size).toBe(ERAS.length);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/theme/eras.test.ts`
Expected: FAIL — cannot find module `./eras`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/theme/eras.ts
export type Era = 'poster' | 'land-use' | 'mural' | 'church';

export const ERAS: Era[] = ['poster', 'land-use', 'mural', 'church'];

interface EraPalette {
  ground: string;
  ink: string;
  accent: string;
  accent2: string;
}

const palettes: Record<Era, EraPalette> = {
  poster: { ground: '#f4efe6', ink: '#111111', accent: '#e4002b', accent2: '#0a3bd6' },
  'land-use': { ground: '#eae3d0', ink: '#16140f', accent: '#ff7a00', accent2: '#0a3bd6' },
  mural: { ground: '#f1ece6', ink: '#141414', accent: '#0aa06e', accent2: '#ff2d8b' },
  church: { ground: '#ece7ef', ink: '#1b1622', accent: '#6b3fa0', accent2: '#e4b200' },
};

/** Per-era palette override (subset of theme vars), scoped to a section wrapper. */
export function eraVars(era: Era): Record<string, string> {
  const p = palettes[era];
  return {
    '--ground': p.ground,
    '--ink': p.ink,
    '--accent': p.accent,
    '--accent-2': p.accent2,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/theme/eras.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/theme/eras.ts src/theme/eras.test.ts
git commit -m "feat(theme): per-era palette overrides + eraVars()"
```

---

## Task 5: Tailwind token mapping + global stylesheet

**Files:**
- Create: `src/styles/global.css`

- [ ] **Step 1: Create `src/styles/global.css`**

Maps the runtime CSS variables (set by `themeVars`) to Tailwind v4 utilities via `@theme`, and defines a small fluid type scale and base body styles. Utilities like `text-ink`, `bg-ground`, `font-display` resolve against the vars set on `<html>`.

```css
@import "tailwindcss";

@theme {
  --color-ground: var(--ground);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-accent: var(--accent);
  --color-accent-2: var(--accent-2);
  --color-stamp: var(--stamp);

  --font-display: var(--font-display);
  --font-body: var(--font-body);
  --font-mono: var(--font-mono);

  /* Fluid type scale (Utopia-style; refine later) */
  --text-step--1: clamp(0.83rem, 0.78rem + 0.22vw, 0.95rem);
  --text-step-0: clamp(1rem, 0.93rem + 0.33vw, 1.19rem);
  --text-step-1: clamp(1.2rem, 1.07rem + 0.6vw, 1.55rem);
  --text-step-2: clamp(1.44rem, 1.23rem + 1vw, 2.02rem);
  --text-step-3: clamp(1.73rem, 1.4rem + 1.6vw, 2.63rem);
  --text-step-4: clamp(2.07rem, 1.58rem + 2.4vw, 3.42rem);
}

:root {
  color-scheme: light;
}

body {
  background-color: var(--ground);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: var(--text-step-0);
  line-height: 1.6;
}
```

- [ ] **Step 2: Verify Tailwind compiles**

Run: `npm run build`
Expected: build succeeds. Note: nothing imports `global.css` until `BaseLayout` does in Task 8, so this step only confirms the file is syntactically valid and the project still builds. The `@theme` block is exercised end-to-end in Task 8's browser check.

- [ ] **Step 3: Commit**

```bash
git add src/styles/global.css
git commit -m "feat(theme): Tailwind v4 @theme token mapping + fluid type scale"
```

---

## Task 6: Content collection + frontmatter schema

**Files:**
- Create: `src/content.config.ts`
- Create: `src/content/manual/01-mandate.md`
- Create: `src/content/manual/04-dealing-with-bills.md`

- [ ] **Step 1: Create `src/content.config.ts`**

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const manual = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/manual' }),
  schema: z.object({
    title: z.string(),
    chapter: z.string(),
    order: z.number(),
    era: z.enum(['poster', 'land-use', 'mural', 'church']),
    type: z.enum(['lesson', 'story', 'how-to', 'principle']),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    printable: z.boolean().default(true),
  }),
});

export const collections = { manual };
```

- [ ] **Step 2: Create `src/content/manual/01-mandate.md`** (authored from `docs/01_mandate.md`)

```markdown
---
title: "Why We Make Propaganda"
chapter: "Introduction"
order: 1
era: poster
type: principle
tags: ["mandate", "why"]
summary: "An artist's propaganda — porous, public, and collaborative — and why we leave our mark."
---

When asked "why do you do propaganda?" we answer: because then you can come back
later and it's proof that you exist.

It's a form of leaving your mark on the world — like any other art. But it also
means you have skin in the game in the place you live. This is the gift and the
responsibility we want to share, so that others have skin in the game too.

It's scary — exposing yourself to others through your work. But it's
transformative. We want this work to inspire others. We want it to be
collaborative at its very core.
```

- [ ] **Step 3: Create `src/content/manual/04-dealing-with-bills.md`**

```markdown
---
title: "Don't Be a Bill"
chapter: "Power & Control"
order: 4
era: poster
type: lesson
tags: ["power", "perseverance", "bills"]
summary: "How the fight for control plays out at the human level — and how to meet it with patience and whimsy."
---

One poster location sat near an apartment where a man we'll call "Bill" lived.
Bill did not like art. Every art poster went up; Bill was quick to tear it down.
Ordinary flyers were left untouched — but the art really bothered him.

One day a mother and child added their own poster: "Who gives you the right to
tear down art?" A friend photographed it before Bill, predictably, tore it down —
then re-posted the photo, bordered in blue painter's tape, and photographed that.
Bill tore it down again. The pattern continued, the original message getting
smaller and smaller inside its borders of blue tape.

The fight for power and control happens at every level. "Bills" are in the world.
They can be confronted. It takes perseverance. It takes patience. It takes
fearlessness. It takes whimsy.
```

- [ ] **Step 4: Verify the schema validates**

Run: `npm run build`
Expected: build succeeds. If a frontmatter field is missing/mistyped, Astro fails the build with a Zod error naming the file — fix and rebuild.

- [ ] **Step 5: Commit**

```bash
git add src/content.config.ts src/content/manual/01-mandate.md src/content/manual/04-dealing-with-bills.md
git commit -m "feat(content): manual collection schema + first two pages"
```

---

## Task 7: Navigation helpers (pure logic)

**Files:**
- Create: `src/content/nav.ts`
- Test: `src/content/nav.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { buildToc, adjacent, type NavEntry } from './nav';

const entries: NavEntry[] = [
  { slug: '04-dealing-with-bills', title: "Don't Be a Bill", chapter: 'Power & Control', order: 4 },
  { slug: '01-mandate', title: 'Why We Make Propaganda', chapter: 'Introduction', order: 1 },
  { slug: '02-poster-era', title: 'The Poster Era', chapter: 'History', order: 2 },
];

describe('buildToc', () => {
  it('sorts entries by ascending order', () => {
    expect(buildToc(entries).map((e) => e.slug)).toEqual([
      '01-mandate',
      '02-poster-era',
      '04-dealing-with-bills',
    ]);
  });

  it('does not mutate the input array', () => {
    const copy = [...entries];
    buildToc(entries);
    expect(entries).toEqual(copy);
  });
});

describe('adjacent', () => {
  it('returns prev and next around a slug', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '02-poster-era')).toEqual({
      prev: toc[0],
      next: toc[2],
    });
  });

  it('returns undefined prev for the first entry', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '01-mandate').prev).toBeUndefined();
  });

  it('returns undefined next for the last entry', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '04-dealing-with-bills').next).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/content/nav.test.ts`
Expected: FAIL — cannot find module `./nav`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/content/nav.ts
export interface NavEntry {
  slug: string;
  title: string;
  chapter: string;
  order: number;
}

/** Return a new array of entries sorted by ascending `order`. */
export function buildToc(entries: NavEntry[]): NavEntry[] {
  return [...entries].sort((a, b) => a.order - b.order);
}

/** Given an ordered TOC and a slug, return the previous/next entries. */
export function adjacent(
  toc: NavEntry[],
  slug: string,
): { prev?: NavEntry; next?: NavEntry } {
  const i = toc.findIndex((e) => e.slug === slug);
  if (i === -1) return {};
  return { prev: toc[i - 1], next: toc[i + 1] };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/content/nav.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/content/nav.ts src/content/nav.test.ts
git commit -m "feat(content): buildToc/adjacent navigation helpers"
```

---

## Task 8: Base layout + fonts + theme application

**Files:**
- Create: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: Create `src/layouts/BaseLayout.astro`**

Self-hosts fonts (Fontsource), imports the global stylesheet, and applies the default theme's CSS variables to `<html>` via `cssVars(themeVars(...))`.

```astro
---
import '@fontsource/archivo-black';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/spectral/400.css';
import '@fontsource/spectral/600.css';
import '../styles/global.css';
import { cssVars } from '../theme/cssVars';
import { themeVars, DEFAULT_THEME } from '../theme/themes';

interface Props {
  title: string;
  description?: string;
}
const { title, description = 'A manual for public propaganda.' } = Astro.props;
const rootStyle = cssVars(themeVars(DEFAULT_THEME));
---
<html lang="en" style={rootStyle}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content={description} />
    <title>{title}</title>
  </head>
  <body>
    <slot />
  </body>
</html>
```

- [ ] **Step 2: Point the temporary index at the layout to smoke-test it**

Replace `src/pages/index.astro` with:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Manual for Public Propaganda">
  <main class="mx-auto max-w-2xl p-8">
    <h1 class="font-display text-accent" style="font-size: var(--text-step-4)">
      Manual for Public Propaganda
    </h1>
    <p class="font-mono text-ink-2">FORM 1-A · FILE NO. 0034</p>
  </main>
</BaseLayout>
```

- [ ] **Step 3: Verify it renders with theme tokens applied**

Run: `npm run dev` then open `http://localhost:4321/propaganda-manual/`.
Expected: heading in a heavy display face colored red (`--accent` = `#e4002b`); the mono line in muted gray. Confirm `<html>` carries the `--accent` etc. inline style (devtools). Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/layouts/BaseLayout.astro src/pages/index.astro
git commit -m "feat(layout): BaseLayout with self-hosted fonts + default theme vars"
```

---

## Task 9: Type/layout primitives

**Files:**
- Create: `src/components/primitives/Prose.astro`
- Create: `src/components/primitives/PullQuote.astro`
- Create: `src/components/primitives/StampMark.astro`

- [ ] **Step 1: Create `src/components/primitives/Prose.astro`**

Wraps rendered markdown; styles headings/links/quotes from tokens only.

```astro
---
// Token-driven reading container. Consumers pass markdown content via <slot/>.
---
<div class="prose-body">
  <slot />
</div>

<style>
  .prose-body :global(h2) {
    font-family: var(--font-display);
    font-size: var(--text-step-3);
    line-height: 1.05;
    margin: 1.6em 0 0.4em;
  }
  .prose-body :global(h3) {
    font-family: var(--font-display);
    font-size: var(--text-step-1);
    margin: 1.4em 0 0.3em;
  }
  .prose-body :global(p) {
    margin: 0 0 1em;
    max-width: 62ch;
  }
  .prose-body :global(a) {
    color: var(--accent-2);
    text-underline-offset: 2px;
  }
  .prose-body :global(blockquote) {
    border-left: 3px solid var(--accent);
    margin: 1.2em 0;
    padding-left: 1em;
    font-style: italic;
    color: var(--ink-2);
  }
</style>
```

- [ ] **Step 2: Create `src/components/primitives/PullQuote.astro`**

```astro
---
interface Props {
  cite?: string;
}
const { cite } = Astro.props;
---
<figure class="pq">
  <blockquote><slot /></blockquote>
  {cite && <figcaption>— {cite}</figcaption>}
</figure>

<style>
  .pq {
    margin: 2rem 0;
    mix-blend-mode: var(--blend);
  }
  .pq blockquote {
    font-family: var(--font-display);
    font-size: var(--text-step-2);
    line-height: 1.05;
    color: var(--accent);
    margin: 0;
  }
  .pq figcaption {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-2);
    margin-top: 0.5rem;
  }
</style>
```

- [ ] **Step 3: Create `src/components/primitives/StampMark.astro`**

```astro
---
interface Props {
  label: string;
  angle?: number;
}
const { label, angle = -9 } = Astro.props;
---
<span class="stamp" style={`transform: rotate(${angle}deg)`}>{label}</span>

<style>
  .stamp {
    display: inline-block;
    border: 2.5px solid var(--stamp);
    color: var(--stamp);
    padding: 4px 9px;
    font-family: var(--font-mono);
    font-weight: 700;
    font-size: var(--text-step--1);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: var(--stamp-opacity);
    border-radius: 3px;
  }
</style>
```

- [ ] **Step 4: Verify primitives render** by temporarily adding them to `index.astro`

Add inside `<main>` of `src/pages/index.astro` (above `</main>`):

```astro
  <PullQuote cite="guy on the street">It makes me feel like I live in a neighborhood.</PullQuote>
  <StampMark label="Torn Down" />
```

And add to the index frontmatter imports:

```astro
import PullQuote from '../components/primitives/PullQuote.astro';
import StampMark from '../components/primitives/StampMark.astro';
```

Run: `npm run dev`, open the page.
Expected: a large red pull-quote with a mono caption; a rotated bordered "TORN DOWN" stamp. Stop the server.

- [ ] **Step 5: Commit**

```bash
git add src/components/primitives src/pages/index.astro
git commit -m "feat(ui): Prose, PullQuote, StampMark token-driven primitives"
```

---

## Task 10: Manual page layout (TOC, era vars, prev/next)

**Files:**
- Create: `src/components/Toc.astro`
- Create: `src/layouts/ManualPage.astro`

- [ ] **Step 1: Create `src/components/Toc.astro`**

Builds the ordered chapter list from the collection; highlights the current slug.

```astro
---
import { getCollection } from 'astro:content';
import { buildToc, type NavEntry } from '../content/nav';

interface Props {
  current: string;
}
const { current } = Astro.props;

const entries = await getCollection('manual');
const navEntries: NavEntry[] = entries.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  order: e.data.order,
}));
const toc = buildToc(navEntries);
---
<nav class="toc" aria-label="Manual contents">
  <p class="toc-label">Contents</p>
  <ol>
    {toc.map((e) => (
      <li aria-current={e.slug === current ? 'page' : undefined}>
        <a href={`${import.meta.env.BASE_URL}${e.slug}/`}>{e.title}</a>
      </li>
    ))}
  </ol>
</nav>

<style>
  .toc-label {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .toc ol { list-style: none; padding: 0; margin: 0.5rem 0 0; }
  .toc li { margin: 0.25rem 0; font-family: var(--font-mono); font-size: var(--text-step--1); }
  .toc a { color: var(--ink); text-decoration: none; }
  .toc a:hover { color: var(--accent); }
  .toc li[aria-current='page'] a { color: var(--accent); font-weight: 700; }
</style>
```

- [ ] **Step 2: Create `src/layouts/ManualPage.astro`**

Wraps `BaseLayout`; applies the page's era palette to the article wrapper; renders TOC, the page body slot, prev/next, and a print button.

```astro
---
import BaseLayout from './BaseLayout.astro';
import Toc from '../components/Toc.astro';
import { getCollection } from 'astro:content';
import { buildToc, adjacent, type NavEntry } from '../content/nav';
import { cssVars } from '../theme/cssVars';
import { eraVars } from '../theme/eras';
import type { CollectionEntry } from 'astro:content';

interface Props {
  entry: CollectionEntry<'manual'>;
}
const { entry } = Astro.props;
const { title, summary, era, chapter, type } = entry.data;

const all = await getCollection('manual');
const navEntries: NavEntry[] = all.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  order: e.data.order,
}));
const toc = buildToc(navEntries);
const { prev, next } = adjacent(toc, entry.id);
const base = import.meta.env.BASE_URL;
const articleStyle = cssVars(eraVars(era));
---
<BaseLayout title={`${title} · Manual for Public Propaganda`} description={summary}>
  <div class="page-grid">
    <aside class="rail"><Toc current={entry.id} /></aside>
    <article class="article" style={articleStyle}>
      <header class="article-head">
        <p class="kicker">{chapter} · {type}</p>
        <h1>{title}</h1>
      </header>
      <slot />
      <nav class="prevnext" aria-label="Pagination">
        {prev ? <a href={`${base}${prev.slug}/`}>← {prev.title}</a> : <span></span>}
        {next ? <a href={`${base}${next.slug}/`}>{next.title} →</a> : <span></span>}
      </nav>
      <button class="print-btn" onclick="window.print()">Print this section</button>
    </article>
  </div>
</BaseLayout>

<style>
  .page-grid {
    display: grid;
    grid-template-columns: 220px minmax(0, 70ch);
    gap: 3rem;
    max-width: 1100px;
    margin: 0 auto;
    padding: 3rem 1.5rem;
  }
  @media (max-width: 800px) {
    .page-grid { grid-template-columns: 1fr; gap: 1.5rem; }
  }
  .article { background-color: var(--ground); color: var(--ink); }
  .kicker {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--accent-2);
  }
  .article-head h1 {
    font-family: var(--font-display);
    font-size: var(--text-step-4);
    line-height: 0.95;
    margin: 0.3rem 0 1.5rem;
  }
  .prevnext {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 3rem;
    border-top: 1px solid var(--ink-2);
    padding-top: 1rem;
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
  }
  .prevnext a { color: var(--ink); text-decoration: none; }
  .prevnext a:hover { color: var(--accent); }
  .print-btn {
    margin-top: 2rem;
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    border: 2px solid var(--ink);
    background: transparent;
    color: var(--ink);
    padding: 0.5rem 0.9rem;
    cursor: pointer;
  }
  .print-btn:hover { background: var(--ink); color: var(--ground); }
</style>
```

- [ ] **Step 3: Typecheck**

Run: `npm run check`
Expected: no type errors. (Resolves whether `entry.id`/`CollectionEntry` types line up.)

- [ ] **Step 4: Commit**

```bash
git add src/components/Toc.astro src/layouts/ManualPage.astro
git commit -m "feat(layout): ManualPage with TOC, era palette, prev/next, print button"
```

---

## Task 11: Per-page route

**Files:**
- Create: `src/pages/[...slug].astro`

- [ ] **Step 1: Create `src/pages/[...slug].astro`**

```astro
---
import { getCollection, render } from 'astro:content';
import ManualPage from '../layouts/ManualPage.astro';
import Prose from '../components/primitives/Prose.astro';

export async function getStaticPaths() {
  const entries = await getCollection('manual');
  return entries.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<ManualPage entry={entry}>
  <Prose>
    <Content />
  </Prose>
</ManualPage>
```

- [ ] **Step 2: Verify both pages render and navigation works**

Run: `npm run dev`. Visit:
- `http://localhost:4321/propaganda-manual/01-mandate/`
- `http://localhost:4321/propaganda-manual/04-dealing-with-bills/`

Expected: each renders its markdown inside the article; the TOC lists both in `order`; the current page is highlighted; prev/next links move between pages. The "Don't Be a Bill" page shows the poster-era palette. Stop the server.

- [ ] **Step 3: Build to confirm static output**

Run: `npm run build`
Expected: `dist/01-mandate/index.html` and `dist/04-dealing-with-bills/index.html` exist.

- [ ] **Step 4: Commit**

```bash
git add src/pages/[...slug].astro
git commit -m "feat(pages): per-page route rendering manual entries"
```

---

## Task 12: Landing page / table of contents

**Files:**
- Modify: `src/pages/index.astro` (replace temporary content)

- [ ] **Step 1: Replace `src/pages/index.astro`**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import { getCollection } from 'astro:content';
import { buildToc, type NavEntry } from '../content/nav';

const entries = await getCollection('manual');
const navEntries: NavEntry[] = entries.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  order: e.data.order,
}));
const toc = buildToc(navEntries);
const base = import.meta.env.BASE_URL;
---
<BaseLayout title="Manual for Public Propaganda">
  <main class="home">
    <p class="formno font-mono">FORM 1-A · FILE NO. 0034 · WEST SEATTLE</p>
    <h1 class="font-display">Manual for<br />Public Propaganda</h1>
    <p class="lede">A how-to, a resource, and a ten-year retrospective. Official looking. Still whimsical.</p>
    <ol class="contents">
      {toc.map((e) => (
        <li>
          <a href={`${base}${e.slug}/`}>
            <span class="ch">{e.chapter}</span>
            <span class="ti">{e.title}</span>
          </a>
        </li>
      ))}
    </ol>
  </main>
</BaseLayout>

<style>
  .home { max-width: 60ch; margin: 0 auto; padding: 4rem 1.5rem; }
  .formno {
    font-size: var(--text-step--1);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .home h1 {
    font-family: var(--font-display);
    font-size: var(--text-step-4);
    line-height: 0.92;
    color: var(--accent);
    margin: 0.4rem 0 1rem;
  }
  .lede { font-size: var(--text-step-1); max-width: 48ch; }
  .contents { list-style: none; padding: 0; margin: 2.5rem 0 0; }
  .contents li { border-top: 1px solid var(--ink-2); }
  .contents a {
    display: flex;
    gap: 1rem;
    align-items: baseline;
    padding: 0.9rem 0;
    text-decoration: none;
    color: var(--ink);
  }
  .contents a:hover .ti { color: var(--accent); }
  .ch {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-2);
    flex: 0 0 9rem;
  }
  .ti { font-family: var(--font-display); font-size: var(--text-step-1); }
</style>
```

- [ ] **Step 2: Verify the landing page**

Run: `npm run dev`, open `http://localhost:4321/propaganda-manual/`.
Expected: title in red display type, a form-number kicker, and a contents list ordered by `order` linking to each page. Stop the server.

- [ ] **Step 3: Commit**

```bash
git add src/pages/index.astro
git commit -m "feat(pages): landing page with table of contents"
```

---

## Task 13: Print stylesheet (zine ladder, rung 1)

**Files:**
- Create: `src/styles/print.css`
- Modify: `src/layouts/BaseLayout.astro` (import print stylesheet)

- [ ] **Step 1: Create `src/styles/print.css`**

```css
@media print {
  /* Hide app chrome; print the article only. */
  .rail,
  .toc,
  .prevnext,
  .print-btn {
    display: none !important;
  }

  .page-grid {
    display: block !important;
    /* !important needed to beat Astro's scoped-style specificity on these */
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  body {
    background: #fff !important;
    color: #000 !important;
    font-size: 11pt;
    line-height: 1.4;
  }

  .article-head h1 {
    font-size: 28pt;
    color: #000 !important;
  }

  /* Avoid splitting headings and quotes across pages. */
  h1, h2, h3 { break-after: avoid; }
  blockquote, figure { break-inside: avoid; }

  @page {
    margin: 2cm;
  }

  a[href]::after {
    content: "";
  }
}
```

- [ ] **Step 2: Import it in `BaseLayout.astro`**

Add below the `import '../styles/global.css';` line:

```astro
import '../styles/print.css';
```

- [ ] **Step 3: Verify print output**

Run: `npm run dev`, open `http://localhost:4321/propaganda-manual/04-dealing-with-bills/`, open the browser print preview (Cmd-P).
Expected: only the article prints (no TOC, no prev/next, no print button); black-on-white; headings don't split awkwardly. Stop the server.

- [ ] **Step 4: Commit**

```bash
git add src/styles/print.css src/layouts/BaseLayout.astro
git commit -m "feat(print): browser-print stylesheet (zine ladder rung 1)"
```

---

## Task 14: GitHub Pages deploy workflow + README

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `README.md`

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

Uses the official Astro Pages action pattern.

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Create `README.md`**

```markdown
# Manual for Public Propaganda

A markdown-first, multi-page reference manual documenting ten years of community
"propaganda" art in West Seattle. Official looking, still whimsical.

## Stack
Astro · React islands · Tailwind v4 (swappable theme tokens) · Motion · Vitest ·
GitHub Pages. Design: `docs/superpowers/specs/`. Plans: `docs/superpowers/plans/`.

## Develop
```bash
npm install
npm run dev      # http://localhost:4321/propaganda-manual/
npm test         # unit tests (pure logic)
npm run check    # astro check + tsc --noEmit
npm run build    # static build to dist/
```

## Adding a page
1. Add `src/content/manual/<nn>-<slug>.md` with frontmatter
   (`title`, `chapter`, `order`, `era`, `type`, `tags`, `summary`).
2. It appears in the TOC automatically, ordered by `order`.

## Theming
All look-and-feel lives in `src/theme/` (`themes.ts`, `eras.ts`). Change the look
by editing tokens — never hardcode color/font in components.

## Deploy
Push to `main` → GitHub Pages via `.github/workflows/deploy.yml`. `base` in
`astro.config.mjs` must match the repo name (`/propaganda-manual/`). Enable Pages
with Source = "GitHub Actions".
```

- [ ] **Step 3: Final full verification**

Run: `npm run check && npm test && npm run build`
Expected: all three green. `dist/` contains `index.html`, `01-mandate/index.html`, `04-dealing-with-bills/index.html`.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: GitHub Pages deploy workflow + README"
```

---

## Done criteria

- `npm run check`, `npm test`, `npm run build` all green.
- Landing page lists chapters in order; each page renders its markdown with the
  correct era palette; TOC + prev/next navigate the manual.
- The theme is swappable by changing `DEFAULT_THEME` in `src/theme/themes.ts`
  (verify by temporarily setting it to `'defaced'` and observing the recolor).
- Any page prints cleanly (article only) via Cmd-P.
- Pushing to `main` deploys to GitHub Pages.

## Not in this plan (future plans)
- Interactives (island slot pattern + poster/Bill/mural toys) — Plan 2.
- Image & riso/dither pipeline (adapt Bear Island's `sharp` script) — Plan 3.
- Paged.js designed-PDF zine export — Plan 4.
- West Seattle site map (reuse Bear Island map) — Plan 5.
- Remaining type/layout primitives from the spec (`Sidenote`, `FormField`,
  `ChapterOpener`) — added as content treatments need them.
- Search; additional manual pages beyond the two seeded here.
