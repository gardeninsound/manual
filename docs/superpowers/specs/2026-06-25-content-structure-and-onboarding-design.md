# Design — Content Structure, Homepage & Claude Onboarding

Date: 2026-06-25
Status: approved (pending spec review)

## Why

The manual is a polished Astro shell with only three written entries (mandate,
poster era, Bills) and a bare table-of-contents homepage. Three gaps:

1. **No agent onboarding.** There is no `CLAUDE.md`, so conventions (content
   schema, theme tokens, interactives, zine pipeline, voice) must be
   rediscovered every session.
2. **No project overview.** The homepage is a TOC with a one-line lede — a
   first-time visitor learns nothing about what this is or who it's for.
3. **Thin, unstructured content.** The chapters that exist are good but few, and
   there is no organizing principle for what a "chapter" is or where new ones go.

## The organizing idea

This is **a manual for *succeeding* at propaganda**, not a chronological history
of one artist. The transferable strategies are the heart; Mike's ten years are
*context* for where those strategies came from.

Two axes, both already half-present in the content schema:

- **`section`** (NEW) — the top-level grouping and the manual's spine:
  `foundations` → `story` → `practice` → `reference`.
- **`type`** — the module kind of a single entry: `lesson` · `story` · `how-to`
  · `principle`. (Unchanged; this is the pattern-language idea from the
  research's editorial models.)

`era` (`poster`/`land-use`/`mural`/`church`) drops from "required spine" to an
**optional theming/context hint** — meaningful for Story pages, optional decoration
for Practice pages.

Each **Practice** entry follows the **two-layer pattern** from the research
(`docs/research/05-personal-voice-and-narrative.md`): a short **lineage sidebar**
("this is part of a tradition called X") beside the **West Seattle story** in the
author's voice that earns the lesson.

## Section order & chapter list

Order numbers are spaced by 10 so future pages slot in without renumbering.
`[write]` = written this pass (real source material exists in the mandate doc /
research). `[scaffold]` = `status: draft` stub with full frontmatter + a summary
+ a lineage hook, rendered as a gentle "being written" page and excluded from the
zine PDF, ready to fill after the author talks to Mike.

### Foundations
| order | title | type | state |
|---|---|---|---|
| 10 | Why We Make Propaganda | principle | polish (exists) |
| 20 | How to Read This Manual | principle | **[write]** |

### The Story *(context — comes before the Practice)*
| order | title | type | era | state |
|---|---|---|---|---|
| 110 | The Poster Era | story | poster | polish (exists) |
| 120 | The Land-Use Sign Takeover | story | land-use | **[write]** |
| 130 | The Gas Station Mural | story | mural | **[write]** |
| 140 | The Admiral Church | story | church | **[write]** |

### The Practice *(the "how to succeed" core)*
| order | title | type | state |
|---|---|---|---|
| 210 | How to Battle Bills | lesson | polish (exists; rename from "Don't Be a Bill") |
| 220 | Wear the Official Costume | principle | **[write]** |
| 230 | Find What Can Be Taken Over | how-to | **[write]** |
| 240 | Keep It Moving | principle | **[write]** |
| 250 | Keep It Porous | principle | **[write]** |
| 260 | Hand Over the Brush | how-to | **[scaffold]** |
| 270 | Cheap, Fast, Many | how-to | **[scaffold]** |
| 280 | Make a Wall Ask a Question | how-to | **[scaffold]** |
| 290 | The Artwork Is the Conversation | principle | **[scaffold]** |
| 300 | Win Over the Gatekeepers | lesson | **[scaffold]** |
| 310 | Document That You Exist | how-to | **[scaffold]** |

### Lineage & Reference
| order | title | type | state |
|---|---|---|---|
| 410 | The Tradition We're Part Of | principle | **[write]** (distilled from research) |
| 420 | Sources & Colophon | reference | **[write]** |

## Mechanics

### 1. Schema evolution — `src/content.config.ts`
- Add `section: z.enum(['foundations','story','practice','reference'])`.
- Make `era` optional: `era: z.enum([...]).optional()`.
- Add `status: z.enum(['published','draft']).default('published')`.
- Keep `chapter` (free-text, used in the page kicker) — but it now derives its
  meaning from `section`. Authors set both; `section` groups, `chapter` labels.
- All existing/new behavior: draft pages render but show a "being written"
  treatment and are forced `printable: false` for the zine.
- **Optional-era theming:** `ManualPage.astro` calls `eraVars(era)`; when `era`
  is undefined (most Practice pages) it must fall back to no era override (the
  base theme tokens). `eraVars` gets a guard returning `{}` for undefined.

### 2. TOC / nav grouping — `src/content/nav.ts`
- Extend `NavEntry` with `section` and `status`.
- Add a `groupBySection(entries)` helper returning sections in fixed order, each
  with its ordered entries. Pure function, unit-tested alongside existing
  `buildToc`/`adjacent` tests.
- `adjacent()` (prev/next) walks the full flattened order across sections —
  unchanged behavior, still driven by `order`.

### 3. Lineage sidebar component — `src/components/primitives/Lineage.astro`
- Props: `tradition` (string, e.g. "Atelier Populaire, Paris 1968") and a default
  slot for the 1–2 sentence "part of a tradition called X" body.
- Styled with theme tokens only (mono kicker, hairline border, `--accent-2`),
  matching `PullQuote`/`StampMark`. Floats beside prose on wide screens, stacks
  on narrow. Rendered in MDX entries.

### 4. Draft treatment — `src/layouts/ManualPage.astro`
- When `status === 'draft'`, render a small mono "DRAFT — being written" stamp
  under the kicker and show the `summary` as a "this page will cover…" note above
  the (possibly empty) body. No new page type; just a conditional.

### 5. Homepage — `src/pages/index.astro`
- Keep the "FORM 1-A" masthead. Add an **overview** block above the contents:
  2–3 short paragraphs — what the manual is (a field guide to community
  propaganda), the porous/official-costume idea, who it's for (laypeople, casual
  activists, neighbors), and how it's organized (story → practice).
- Render the TOC **grouped by section** (section heading + its entries) instead
  of one flat list. Draft entries shown with a muted "soon" marker.

### 6. `CLAUDE.md` (repo root)
Teach an agent to work here without re-deriving everything:
- What the project is + the strategy-spine organizing idea (link this spec).
- Stack: Astro 5, React islands, Tailwind v4, Motion, Vitest, GitHub Pages.
- **Content authoring:** the frontmatter schema (all fields, the `section`/`type`
  axes), the two-layer Practice entry pattern + `Lineage` component, the
  `[write]`/`[scaffold]` (`status: draft`) workflow, file naming
  `NN-slug.md(x)`, `order` spacing convention.
- **Theme rule:** all color/font via `src/theme/` tokens — never hardcode.
- **Interactives:** registry in `src/interactives/`, embed via `<Interactive />`,
  add a zine caption in `scripts/zine/interactives.json`.
- **Zine:** `npm run pdf`; drafts are excluded.
- **Commands:** `npm run dev / test / check / build / pdf`.
- **House voice:** first-person, specific over abstract, every lesson earned by a
  concrete West Seattle moment, official-looking but whimsical, non-partisan.
- **Commits:** authored as `vlandham`.

### 7. Text cleanup (light — preserve voice & facts)
- `docs/01_mandate.md`: tighten the prose and tidy the "Raw Notes" tail into a
  clearly-marked source-notes section. No invented facts, no restructuring of
  meaning. (This stays the human source-of-truth doc, separate from the site
  content.)
- The three existing chapters: light line-edits only; rename "Don't Be a Bill" →
  "How to Battle Bills" and add `section`/(kept) fields.

## Voice & house rules (applied to all written entries)
- First person, plural where it fits the existing pages ("we").
- A specific West Seattle moment carries every principle — no abstract lectures.
- Lineage sidebars situate without lecturing: 1–2 sentences, then back to the story.
- Official-looking but whimsical; non-partisan (method, not campaigns).
- Facts come only from `docs/01_mandate.md` and `docs/research/`. Where a
  scaffolded page needs detail we don't have, it stays a draft stub — we do not
  invent Mike's history.

## Testing
- Unit tests (Vitest, pure logic): `groupBySection` ordering & section bucketing;
  `adjacent` still correct across the grouped TOC; existing nav/theme tests pass.
- `npm run check` (astro check + tsc) clean.
- `npm run build` succeeds; spot-check homepage, a written Practice page (with a
  Lineage sidebar), and a draft stub render.
- `npm run pdf` still builds and omits drafts.

## Out of scope
- New interactive islands (the poster-pole stays as-is).
- Visual/theme redesign beyond the homepage overview block and the Lineage
  primitive.
- Writing the `[scaffold]` pages' full bodies (deferred until the Mike interview).
- Any change to deploy / CI.
