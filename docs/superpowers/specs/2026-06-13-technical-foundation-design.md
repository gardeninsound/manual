# Manual for Public Propaganda — Technical Foundation Design

**Date:** 2026-06-13
**Status:** Approved (design); pending spec review
**Related:** `docs/01_mandate.md` (project mandate)

## Purpose

Establish the technical foundation for the *Manual for Public Propaganda* — a
markdown-first, multi-page reference manual documenting ten years of community
"propaganda" art in West Seattle. The manual is a how-to guide, a resource for
other communities, and a retrospective. It must be **official-looking but
whimsical**, authored largely in markdown, support **inline interactive
experiences**, and offer a path to **zine/print export**.

This document defines the stack, content model, site structure, interactivity
pattern, print/zine strategy, and the relationship to the sibling Bear Island
project. It deliberately scopes a **v1**; later capabilities are noted as
explicitly additive so the architecture does not foreclose them.

## Context

A sibling project, **Bear Island** (`/Users/jvallandingham/code/js/bear_island`),
is a single-page scrollytelling *showcase* of the same artist. It establishes a
visual language and a reusable toolkit we draw from:

- Vite + React 19 + TypeScript, Tailwind v4 (CSS-variable palette, recolored
  per-section), Motion (`motion/react`), Lenis, Vitest + Testing Library.
- A `sharp`-based image pipeline (`scripts/process-images.mjs`) producing
  WebP/JPG + blur-up LQIP + a generated manifest.
- An "experiments sandbox" for prototyping effects before promotion.

The manual is a **different shape** from Bear Island: a multi-page,
markdown-heavy reference with embedded interactives and a print path, rather than
one curated scroll narrative backed by typed content data. We therefore reuse
Bear Island's *component/visual/tooling* layers but adopt a content-native app
shell.

## Decisions (from brainstorming)

1. **Primary experience:** multi-page reference manual (chapters/sections, each
   its own page; browseable, linkable, skimmable).
2. **Zine/print:** build as a difficulty ladder; do not commit to a fidelity
   level. Ship browser-print first; keep designed-PDF and folding-imposition open.
3. **Framework:** Astro + React islands (keeps Tailwind v4, Motion, Bear Island
   components and image pipeline).
4. **Submissions:** authored-only for v1 (site stays 100% static). Live
   community submissions are out of scope for v1 but must remain addable later.
5. **Interactives:** several from the start (three flagship toys + a reusable slot
   pattern).
6. **Deploy:** GitHub Pages via Actions, static output.
7. **Repo:** new separate repository (`bearisland-manual` (GitHub repo slug; npm package name stays `propaganda-manual`)); commits authored by
   `vlandham`.
8. **Visual direction:** through-line is *"an official document being defaced"* —
   bureaucratic chrome underneath, riso poster takeover on top (mirrors painting
   over a land-use sign). v1 default leans toward the **high-contrast agitprop**
   treatment, but the look is **not locked**: it is expressed entirely as swappable
   theme tokens so it can evolve (or change direction) later without touching
   components or content. See "Theming & design tokens."

## Stack

| Layer | Choice | Reused from Bear Island |
|---|---|---|
| Framework | Astro (static output) + React islands | New shell; React components reusable |
| Styling | Tailwind v4, CSS-variable palette system | Lifted |
| Animation | Motion (`motion/react`), inside islands | Lifted |
| Language | TypeScript | Lifted |
| Content | Astro content collections (Markdown / MDX) | New (replaces typed-data model) |
| Images | `sharp` + adapted `process-images.mjs` (WebP/JPG, LQIP, manifest) | Lifted |
| Print/zine | Browser `@media print` first; Paged.js at the designed-PDF step | New |
| Unit tests | Vitest + Testing Library | Lifted |
| Browser/visual + PDF gen | Playwright | Available |
| Deploy | GitHub Pages via Actions (static) | Pattern lifted |

**Rationale for Astro over staying on Vite + React:** content is markdown and the
manual is many pages. Astro ships zero JS per page by default and hydrates only
the interactive islands (`client:visible`), so an interactive loads only when
scrolled into view. The Bear Island parts worth keeping (Tailwind theme, Motion,
components, image pipeline) run inside islands; the app shell (routing, nav,
markdown rendering) is what Astro provides that Bear Island hand-rolled.

## Content model

Markdown/MDX files are the **source of truth and the runtime** (no
transport-to-typed-data step like Bear Island). Typed frontmatter via Astro
content collections.

```
src/content/manual/
  01-mandate.md
  02-poster-era.md
  03-land-use-signs.md
  04-dealing-with-bills.mdx     # MDX: embeds an interactive
  ...
```

Frontmatter schema (validated by a content-collection Zod schema):

- `title` (string)
- `chapter` (string) and `order` (number) — navigation/sequence
- `era` (enum: `poster` | `land-use` | `mural` | `church`) — drives palette
- `type` (enum: `lesson` | `story` | `how-to` | `principle`) — drives page chrome
- `tags` (string[])
- `summary` (string)
- `printable` (boolean, default true)

The `type` taxonomy is borrowed from modular activist handbooks (see References):
consistent per-type page chrome makes navigation and the zine export coherent.

## Site structure

- **Landing/intro** — designed, whimsical, light Bear Island-style motion; sets
  the "sly smile" tone.
- **Manual pages** — generated from the content collection: chapter nav / TOC,
  prev-next links, and a per-page "Print this section" affordance.
- **Layouts** — one reusable Astro layout per page `type` (lesson / story /
  how-to / principle), plus the landing layout.
- **Theme** — "official but whimsical": official-document chrome (form numbers,
  rubber-stamp marks, monospace field labels) wrapped around riso-pop color.
  Per-era recoloring via Bear Island's CSS-variable approach (`--ground`,
  `--ink`, `--ink-2`, `--accent`); components never branch on era identity.

## Interactives

A clean **island pattern**. Each interactive is a React component in
`src/interactives/`, prototyped standalone at its own route (Bear Island's
"experiments sandbox" idea), then embedded in any MDX page via a slot:

```mdx
<Interactive name="poster-pole" client:visible />
```

A small registry maps `name` → component so MDX stays declarative and unknown
names fail loudly.

Three flagship interactives for v1, each tied to a mandate lesson:

1. **Post-a-poster-to-a-pole** — the flagship toy; the literal example from the
   mandate.
2. **The "Bill" loop** — post art, "Bill" tears it down, you re-post a
   photo-of-the-photo bordered in blue tape; it shrinks each cycle. Dramatizes
   the perseverance/whimsy lesson.
3. **Mural layering toy** — stack strokes/letters on a wall; old messages become
   the backdrop for new ones (the "100 iterations, 200 collaborators" idea).

Interactives must honor reduced motion (collapse to a static/gentle state),
following Bear Island convention.

## Typography & layout

The "official but whimsical" tone is carried primarily by type and grid.

**Three-voice type system:**

1. **Display / propaganda voice** (chapter titles, pull quotes) — characterful,
   poster-like. Lead candidate: **Redaction** (redaction.us), which ships in
   *grades* (10–100) simulating ink spread/degradation — a riso/photocopy quality
   that reads as both "official document" and "artistic." Alternatives:
   Bricolage Grotesque, Archivo Black, Anton (woodtype-condensed poster energy).
2. **Body / reading voice** — a readable humanist serif (Newsreader, Source Serif,
   or Spectral); leans "published/official" and holds up at length.
3. **Bureaucratic voice** — a monospace (Spline Sans Mono, JetBrains Mono, or
   Departure Mono) set uppercase + letterspaced for official chrome: form numbers,
   field labels, file references, stamp text.

**Type mechanics:**
- Modular, **fluid (`clamp()`) type scale** generated with **Utopia.fyi** (fluid
  type *and* spacing), exposed as Tailwind v4 `@theme` tokens.
- Maintain a **baseline rhythm** (consistent vertical spacing).
- OpenType features on: ligatures, **tabular/lining figures** for official
  numbers, small caps for labels, drop caps/versals on chapter openers.
- **Self-host fonts** via **Fontsource** (or Astro font API), variable where
  possible, `font-display: swap` + preload + subset (no FOUT; fast on Pages).

**Layout system:**
- **Manuscript/column grid with a sidenote margin** (Tufte-style) for collaborator
  quotes, the "Bill" anecdotes, marginalia, and how-to asides. Reference: Tufte CSS.
  Sidenotes collapse to inline/footnote on mobile and in print.
- **Official-document chrome as a layout system** (not decoration): form numbers,
  file stamps, dotted signature lines, classification banners, perforated/tear
  edges, rubber-stamp overlays — consistently placed.
- **Riso/overprint aesthetic:** `mix-blend-mode: multiply`, halftone textures,
  registration-offset duplicate type — which also expresses the mandate's idea of
  messages layered over one another (old messages as backdrop).
- **Big pull quotes** for street voices; **per-era palette shifts** over a constant
  grid (variety without chaos).
- **Grid parity between web and zine** so the layout maps cleanly to print pages,
  de-risking the zine export.

**Type/layout primitives layer** (shared by pages and the zine):
`Prose`, `Sidenote`, `PullQuote`, `StampMark`, `FormField`, `ChapterOpener`.

References: Utopia.fyi (fluid type/space), Tufte CSS (sidenotes), Redaction
(redaction.us), Fontsource; riso/Swiss-grid inspiration (Müller-Brockmann grid
systems, subverted).

## Theming & design tokens

The visual look is an **isolated, swappable layer** — a generalization of Bear
Island's `phaseThemeVars` into a full design-token system. Goal: restyle the
entire manual (or A/B a new direction) by editing tokens, with **no component or
content changes**.

```
src/theme/
  tokens.css   # the variables: color, type, space, chrome knobs
  themes.ts    # named themes (palette + knob presets) -> emit CSS vars
  eras.ts      # per-era palette overrides (poster / land-use / mural / church)
```

**Tokens (the only knobs):**
- Color: `--ground`, `--ink`, `--ink-2`, `--accent`, `--accent-2`, `--stamp`.
- Type: `--font-display`, `--font-body`, `--font-mono` + fluid type scale (Utopia).
- Space: the spacing scale.
- Chrome knobs: `--paper-texture` (on/off), `--rule-style`, `--blend`
  (multiply/normal), corner radius, stamp opacity — the switches that turn one
  direction into another.

**Rules:**
1. Nothing visual is hardcoded in components — they read only `var(--*)` and
   Tailwind utilities mapped to tokens. Never branch on theme/era identity.
2. A **theme** is a named bundle of token values (`agitprop`, `defaced`,
   `editorial`, …). The three explored directions become theme *presets*;
   switching the whole site's look = changing one theme name.
3. **Per-era palettes** are token overrides scoped to a section wrapper — same
   mechanism, smaller surface.
4. **Tailwind v4 `@theme`** maps tokens to utility classes (both `var(--ink)` and
   `text-ink` from one definition).
5. The type/layout primitives (`Prose`, `PullQuote`, `StampMark`, `FormField`,
   `ChapterOpener`) consume only tokens, so restyling propagates for free.

## Zine / print — difficulty ladder

The content is markdown and independent of presentation, which keeps all three
rungs open with no content rewrite:

1. **v1 — browser-print stylesheet.** A `@media print` layer: control page
   breaks, hide nav/interactives, swap to print-friendly type. Every page is
   Cmd-P / save-to-PDF clean. Ships immediately.
2. **Later — designed pages → generated PDF.** Dedicated zine layouts (real
   spreads, page sizing, art bleed) rendered to PDF via **Paged.js** (CSS Paged
   Media: margins, page breaks, crop marks) and/or Playwright at build time.
3. **Later — print-shop imposition.** Page reordering for folding (8-page fold /
   saddle-stitch signatures) plus bleed/crop marks. Purely additive; build only
   if real booklets are wanted.

v1 implements rung 1 and structures content so rungs 2–3 are additive.

## Out of scope for v1 (kept open by design)

- **Live community submissions** (uploads, moderation, auth, database). The
  static architecture can later gain a form → email/GitHub-issue path
  (lightweight) or a backend on a platform with functions, without re-authoring
  content.
- **Designed-PDF and imposition** zine rungs (see ladder above).
- **Search** — Astro/Starlight patterns exist; add when content volume warrants.

## Repo & deploy

- New separate repository `bearisland-manual` (GitHub repo slug; npm package name stays `propaganda-manual`). Commits authored by `vlandham`
  (`git config user.name "vlandham"`; email currently
  `vlandham@users.noreply.github.com` — adjust if a different address is wanted).
- Lift from Bear Island as a starting kit: `theme/`, `process-images.mjs`, the
  Vitest setup, and selected presentational components.
- Static output deployed to **GitHub Pages** via a GitHub Actions workflow
  (mirrors Bear Island's `.github/workflows/deploy.yml`). Set Astro `base` to the
  repo name; enable Pages with Source = "GitHub Actions".

## References

**Content / manual capability (closest cousins):**
- **Beautiful Trouble** (beautifultrouble.org) — modular manual of
  tactics/principles/case-studies/theories for activists; near-direct model for
  the `type` taxonomy.
- **Whole Earth Catalog** — canonical community DIY / "access to tools" aesthetic.
- **Public Lab** (publiclab.org) — community-driven DIY how-to guides with
  contributions; functional model for a community manual + future submissions.

**Interactive / explorable:**
- **Nicky Case explorables** (ncase.me) — whimsical inline interactives that
  carry a message; model for the poster/Bill toys.
- **Bret Victor, "Explorable Explanations"** + **explorabl.es** — philosophy of
  interactive-in-the-text.
- **The Pudding** (pudding.cool), **The Public Domain Review** — prose mixed with
  interaction / editorial layout.

**Aesthetic — propaganda & protest graphics (the "sly smile"):**
- **Atelier Populaire** (Paris, May '68) — urgent screenprinted protest posters;
  close historical cousin to street-poster propaganda.
- **Emory Douglas** (Black Panther Party newspaper) — bold revolutionary graphics.
- **Gran Fury / ACT UP** ("SILENCE = DEATH") — activist design in public space.
- **Russian Constructivist agitprop** (Rodchenko, El Lissitzky) — the literal
  "propaganda" aesthetic, played with a wink.
- **Shepard Fairey / OBEY** — street propaganda, stencils, public-space takeover;
  directly parallel to Mike's practice.

**Aesthetic — riso, dither, zine, bureaucratic:**
- Risograph studios (Risotto, Hato Press, People of Print) — limited-palette
  overprint look (shared with Bear Island's visual DNA).
- Crap Hound, punk/cut-and-paste zine culture, zine-fold/imposition guides.
- Military FM-series field manuals, vintage scouting handbooks, IKEA-style
  wordless instruction diagrams — for whimsical how-to chrome.

**Functionality, performance & ethos:**
- **Low-Tech Magazine — solar** (solar.lowtechmagazine.com) — *user-supplied.*
  **Dithered images** (limited palettes) that are riso-adjacent **and** tiny;
  static, self-hosted, no trackers, offline-readable; constraints made visible
  (battery/weather indicators). Philosophically aligned: a manual about community
  ownership and combating power structures is more honest on low-tech, durable,
  platform-independent infrastructure — the medium as message. **Adopt dithering
  as a deliberate visual + performance technique.**
- **anemone.studio** — *user-supplied.* Referenced for its **risograph prints** —
  the limited-palette, overprinted, grainy riso look to carry into the visual
  language and image treatment (alongside Risotto / Hato / People of Print above).
- **Hundred Rabbits** (100r.co) — off-grid, low-power, offline-first tools + a
  hand-made aesthetic; pairs with Low-Tech Magazine.
- **Are.na** — community-curated collections/boards; model for the future
  "submitted photos / collected interpretations" documentation feature.
- **A map of the sites** — reuse Bear Island's West Seattle map
  (`src/components/map/`) to show *where* posters/signs/the mural/the church were
  taken over; high-value for a place-based manual.

**Tooling references:**
- **Astro Starlight** — docs theme on Astro; reference implementation for
  nav/TOC/search patterns to borrow or extend.
- **Utopia.fyi** (fluid type/space), **Tufte CSS** (sidenotes/marginalia),
  **Redaction** (redaction.us), **Fontsource** (self-hosted fonts).
- **Paged.js** docs; **Electric Zine Maker** — for the print/zine endgame.

## Success criteria for v1

- A reader can browse a multi-page manual generated from markdown, with working
  navigation and per-era theming.
- At least the three flagship interactives are embeddable in MDX via the slot
  pattern and work (with reduced-motion fallbacks).
- Any page prints cleanly to PDF from the browser.
- The site builds statically and deploys to GitHub Pages via Actions.
- `npm test` and a typecheck pass; visual checks done in a real browser.
