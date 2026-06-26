# CLAUDE.md — Onboarding for Manual for Public Propaganda

A markdown-first Astro site documenting ten years of community "propaganda" art in West
Seattle. Official looking, still whimsical.

**Full design spec:** `docs/superpowers/specs/2026-06-25-content-structure-and-onboarding-design.md`
**Primary source:** `docs/01_mandate.md` · **Research:** `docs/research/`

---

## What this is

A field guide to public propaganda — the artist's kind, made with a sly smile. Built
from Mike's ten years of work in West Seattle, written for neighbors, casual activists,
anyone who wants to leave a mark and give others skin in the game.

**The strategy spine (canonical section order):**

```
foundations → story → practice → reference
```

- **Foundations** — orientation and why
- **The Story** — Mike's ten years of context (poster era, land-use signs, gas-station
  mural, Admiral Church)
- **The Practice** — transferable strategies, each earned by a specific West Seattle moment
- **Lineage & Reference** — the traditions this work belongs to, sources, colophon

---

## Stack & commands

| Tech | Role |
|------|------|
| Astro 5 | static site framework |
| React 19 islands | interactive components |
| Tailwind v4 | utility styles (token-based only) |
| Motion | animations |
| Vitest | unit tests (pure logic only) |
| MDX | content with component embeds |
| Typst + pandoc | zine PDF export |

```bash
npm run dev      # http://localhost:4321/bearisland-manual/
npm test         # unit tests
npm run check    # astro check + tsc --noEmit (expect 0 errors)
npm run build    # static build to dist/
npm run pdf      # zine PDF → print/manual.pdf
```

---

## Content authoring

**Files:** `src/content/manual/*.md` or `*.mdx` (use MDX when embedding components).

**Filenames:** descriptive kebab-case slugs — e.g. `keep-it-moving.md`. No numeric
prefix required; ordering is driven by `order` frontmatter.

### Full frontmatter schema

```yaml
---
title: "Human-readable title"          # required
chapter: "Section name as displayed"   # required — free text, shown in page kicker
section: foundations                   # required — one of: foundations | story | practice | reference
order: 240                             # required — integer, spaced by 10s so pages can be inserted
era: mural                             # optional — one of: poster | land-use | mural | church
type: principle                        # required — one of: lesson | story | how-to | principle
tags: ["iteration", "mural"]           # optional array
summary: "One sentence preview."       # required
status: published                      # optional — published (default) | draft
printable: true                        # optional — true (default) | false
---
```

- `section` groups pages in the nav and homepage; `type` is the module kind.
- `order` numbers ascend across all sections so prev/next navigation works globally.
- `era` is optional; used for palette theming on Story pages, decoration only elsewhere.

### The two-layer Practice pattern

Practice pages are `.mdx` and embed a `<Lineage>` sidebar alongside the West Seattle story:

```mdx
import Lineage from '../../components/primitives/Lineage.astro';

<Lineage tradition="WPA posters · Détournement">
  The WPA printed ~2 million civic posters with no mandated house style — proof
  the "official" form belongs to whoever picks it up. Détournement reuses a
  familiar form to carry a new meaning.
</Lineage>

The derelict Land Use sign in front of West Seattle High School still had its
mounting hardware, its official coloring — it just no longer had any city business.
So we painted on it...
```

The sidebar floats right on wide screens, stacks on narrow. Keep the lineage note to
1–2 sentences, then let the West Seattle story carry the lesson.

### Drafts

Set `status: draft` on any page that is a scaffold or work-in-progress:

- Renders a "Draft · being written" stamp on the page.
- Shows "· soon" after the title in the nav rail.
- **Excluded from the zine PDF** automatically.

A draft stub needs: complete frontmatter + a one-line italic body note with the intended
content and lineage source so a future author knows where to start.

---

## Theme rule

**Never hardcode color or font** in components or content. All look-and-feel lives in
`src/theme/`. Use only these CSS custom properties:

| Token | Role |
|-------|------|
| `--ground` | page background |
| `--ink` | primary text |
| `--ink-2` | secondary / muted text |
| `--accent` | primary accent |
| `--accent-2` | secondary accent |
| `--font-display` | display / heading typeface |
| `--font-mono` | monospace / kicker typeface |
| `--text-step-*` | fluid type scale steps (e.g. `--text-step-0`, `--text-step--1`) |

---

## Interactives

- **Registry:** `src/interactives/` — one file per interactive island.
- **Embed in MDX:** `<Interactive name="poster-pole" />`
- **Zine caption:** add an entry in `scripts/zine/interactives.json` so the PDF
  replaces the island with a caption + live URL + QR code.

---

## Zine

`npm run pdf` → `print/manual.pdf` (half-letter, 5.5×8.5 in, suitable for zine printing).

- Tune page size, margins, fonts, and the colophon in `scripts/zine/zine.config.json`.
- Draft pages (`status: draft`) are automatically excluded.
- Impose into a foldable booklet with Spectrolite.

---

## Voice & house rules

- **First person** — "we" where the existing pages use it.
- **Specific over abstract** — every lesson must be earned by a real, named West Seattle
  moment (a corner, a sign, a wall, a date).
- **Official-looking but whimsical** — match the tone of `docs/01_mandate.md` and
  `src/content/manual/04-dealing-with-bills.md`.
- **Non-partisan** — method and craft, not campaigns or parties.
- **Facts only from** `docs/01_mandate.md` and `docs/research/`. If a scaffold page
  needs detail that isn't in those files, it stays a draft stub — do not invent Mike's
  history, dates, names, or counts.

---

## Tests

Unit tests cover **pure logic only** — no DOM, no Astro rendering:

- `src/content/nav.ts` — `buildToc`, `adjacent`, `groupBySection`
- `src/theme/` — `eraVars` guard, palette lookups
- `scripts/zine/preprocess.mjs` — `selectPrintable` (draft/printable filtering)

Run: `npm test`

Tests live alongside their source files (`*.test.ts` / `*.test.mjs`). Keep tests
red-green-commit (TDD) for any new pure-logic helpers.

---

## Git workflow

- **Author:** `vlandham`
- **Branch:** feature branch → PR → merge to `main`
- **Deploy:** push to `main` triggers GitHub Pages via `.github/workflows/deploy.yml`
- **Commit trailer:** every commit message ends with:
  ```
  Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
  ```
