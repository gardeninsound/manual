# Content Structure, Homepage & Claude Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reframe the manual around a strategy spine (foundations → story → practice → reference), add a project-overview homepage, a reusable lineage sidebar, draft-scaffolding, written + scaffolded chapters, and a `CLAUDE.md`.

**Architecture:** Astro content collection gains a `section` axis (grouping) + `status` (published/draft); `era` becomes optional theming only. Pure nav/theme logic is unit-tested; layouts/pages/components consume it; content is markdown/MDX following a two-layer (lineage + story) pattern. The zine pipeline excludes drafts.

**Tech Stack:** Astro 5, React 19 islands, Tailwind v4, Motion, Vitest, MDX, Typst/pandoc (zine).

## Global Constraints

- **Theme tokens only** — never hardcode color/font in components or content; use `src/theme/` CSS vars (`--ground`, `--ink`, `--ink-2`, `--accent`, `--accent-2`, `--font-display`, `--font-mono`, `--text-step-*`).
- **Facts come only from** `docs/01_mandate.md` and `docs/research/*`. Do not invent Mike's history, dates, names, or counts. If a scaffold page needs unknown detail, it stays a draft stub.
- **Voice:** first-person ("we"), specific West Seattle moment carries every principle, official-looking but whimsical, non-partisan (method not campaigns). Match the tone of the existing `01-mandate.md` / `04-dealing-with-bills.md`.
- **File naming:** content files are descriptive kebab-case slugs (e.g. `keep-it-moving.md`); ordering is driven by the `order` frontmatter field, spaced by 10s. Existing files keep their current names/slugs.
- **Commits:** end messages with `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`. Author is `vlandham`. Work happens on branch `content-structure-and-onboarding` (already created).
- **Section order (canonical):** `foundations` → `story` → `practice` → `reference`.

---

### Task 1: Schema evolution + optional-era theming

Add `section`/`status`, make `era` optional, guard `eraVars`, and migrate the 3 existing pages' frontmatter in the same commit so `astro check` stays green.

**Files:**
- Modify: `src/content.config.ts`
- Modify: `src/theme/eras.ts`
- Modify: `src/theme/eras.test.ts`
- Modify: `src/content/manual/01-mandate.md` (add `section`)
- Modify: `src/content/manual/02-poster-era.mdx` (add `section`)
- Modify: `src/content/manual/04-dealing-with-bills.md` (add `section`, retitle, reorder)

**Interfaces:**
- Produces: collection schema fields `section: 'foundations'|'story'|'practice'|'reference'`, `status: 'published'|'draft'` (default `'published'`), `era?` (optional). `eraVars(era?: Era): Record<string,string>` returns `{}` when `era` is undefined.

- [ ] **Step 1: Add a failing eraVars guard test**

In `src/theme/eras.test.ts` add inside `describe('eras', ...)`:

```ts
  it('returns an empty override when era is undefined', () => {
    expect(eraVars(undefined)).toEqual({});
  });
```

- [ ] **Step 2: Run it, expect FAIL**

Run: `npx vitest run src/theme/eras.test.ts`
Expected: FAIL (eraVars(undefined) throws / palette undefined).

- [ ] **Step 3: Guard `eraVars`**

In `src/theme/eras.ts` replace the signature/first line of `eraVars`:

```ts
export function eraVars(era?: Era): Record<string, string> {
  if (!era) return {};
  const p = palettes[era];
```

- [ ] **Step 4: Run it, expect PASS**

Run: `npx vitest run src/theme/eras.test.ts`
Expected: PASS (all eras tests).

- [ ] **Step 5: Update the collection schema**

In `src/content.config.ts` set the schema to:

```ts
  schema: z.object({
    title: z.string(),
    chapter: z.string(),
    section: z.enum(['foundations', 'story', 'practice', 'reference']),
    order: z.number(),
    era: z.enum(['poster', 'land-use', 'mural', 'church']).optional(),
    type: z.enum(['lesson', 'story', 'how-to', 'principle']),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    status: z.enum(['published', 'draft']).default('published'),
    printable: z.boolean().default(true),
  }),
```

- [ ] **Step 6: Migrate existing frontmatter**

`01-mandate.md` frontmatter: add `section: foundations` and set `order: 10`.
`02-poster-era.mdx` frontmatter: add `section: story` and set `order: 110`.
`04-dealing-with-bills.md` frontmatter: add `section: practice`, set `order: 210`, change `title:` to `"How to Battle Bills"`. (Leave the filename/slug as-is.)

- [ ] **Step 7: Verify build typechecks**

Run: `npm run check`
Expected: 0 errors. (All three pages validate against the new schema.)

- [ ] **Step 8: Commit**

```bash
git add src/content.config.ts src/theme/eras.ts src/theme/eras.test.ts src/content/manual/01-mandate.md src/content/manual/02-poster-era.mdx src/content/manual/04-dealing-with-bills.md
git commit -m "feat(content): add section/status schema, optional era, migrate existing pages

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: `groupBySection` nav helper + extended `NavEntry`

**Files:**
- Modify: `src/content/nav.ts`
- Modify: `src/content/nav.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces:
  - `NavEntry` gains `section: Section` and `status: 'published' | 'draft'`.
  - `type Section = 'foundations' | 'story' | 'practice' | 'reference'`
  - `SECTIONS: { key: Section; label: string }[]` in canonical order with labels: foundations→`"Foundations"`, story→`"The Story"`, practice→`"The Practice"`, reference→`"Lineage & Reference"`.
  - `groupBySection(entries: NavEntry[]): { key: Section; label: string; entries: NavEntry[] }[]` — canonical section order, entries sorted by `order`, empty sections omitted. Does not mutate input.
  - `buildToc`/`adjacent` unchanged (still global `order` sort; cross-section prev/next works because orders ascend across sections).

- [ ] **Step 1: Write failing tests**

Replace the top of `src/content/nav.test.ts` so fixtures carry the new fields and add a `groupBySection` block:

```ts
import { describe, it, expect } from 'vitest';
import { buildToc, adjacent, groupBySection, type NavEntry } from './nav';

const entries: NavEntry[] = [
  { slug: '04-dealing-with-bills', title: 'How to Battle Bills', chapter: 'Power & Control', section: 'practice', order: 210, status: 'published' },
  { slug: '01-mandate', title: 'Why We Make Propaganda', chapter: 'Introduction', section: 'foundations', order: 10, status: 'published' },
  { slug: '02-poster-era', title: 'The Poster Era', chapter: 'History', section: 'story', order: 110, status: 'published' },
];

describe('groupBySection', () => {
  it('returns sections in canonical order, skipping empty ones', () => {
    expect(groupBySection(entries).map((g) => g.key)).toEqual([
      'foundations', 'story', 'practice',
    ]);
  });

  it('orders entries within a section by ascending order', () => {
    const extra = [...entries, { slug: 'x', title: 'X', chapter: 'P', section: 'practice', order: 220, status: 'published' } as NavEntry];
    const practice = groupBySection(extra).find((g) => g.key === 'practice')!;
    expect(practice.entries.map((e) => e.slug)).toEqual(['04-dealing-with-bills', 'x']);
  });

  it('does not mutate the input array', () => {
    const copy = [...entries];
    groupBySection(entries);
    expect(entries).toEqual(copy);
  });
});
```

(The existing `buildToc`/`adjacent` describe blocks remain; their `.toEqual` order expectations still hold under the new `order` values — leave their assertions but they now reference the updated fixture slugs/orders, which are unchanged in slug terms.)

- [ ] **Step 2: Run, expect FAIL**

Run: `npx vitest run src/content/nav.test.ts`
Expected: FAIL (`groupBySection` not exported; `NavEntry` missing fields).

- [ ] **Step 3: Implement in `src/content/nav.ts`**

Add above `buildToc`:

```ts
export type Section = 'foundations' | 'story' | 'practice' | 'reference';

export const SECTIONS: { key: Section; label: string }[] = [
  { key: 'foundations', label: 'Foundations' },
  { key: 'story', label: 'The Story' },
  { key: 'practice', label: 'The Practice' },
  { key: 'reference', label: 'Lineage & Reference' },
];
```

Extend `NavEntry`:

```ts
export interface NavEntry {
  slug: string;
  title: string;
  chapter: string;
  section: Section;
  order: number;
  status: 'published' | 'draft';
}
```

Add the function:

```ts
/** Group entries into canonical sections, each ordered by `order`. Empty sections omitted. */
export function groupBySection(
  entries: NavEntry[],
): { key: Section; label: string; entries: NavEntry[] }[] {
  return SECTIONS.map(({ key, label }) => ({
    key,
    label,
    entries: entries.filter((e) => e.section === key).sort((a, b) => a.order - b.order),
  })).filter((g) => g.entries.length > 0);
}
```

- [ ] **Step 4: Run, expect PASS**

Run: `npx vitest run src/content/nav.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/content/nav.ts src/content/nav.test.ts
git commit -m "feat(nav): add section type, SECTIONS, and groupBySection helper

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: `Lineage` sidebar primitive

**Files:**
- Create: `src/components/primitives/Lineage.astro`

**Interfaces:**
- Produces: `<Lineage tradition="...">body</Lineage>` — `tradition` is a short label string; default slot is the 1–2 sentence "part of a tradition called X" body. Uses theme tokens only; floats right on wide screens, stacks on narrow.

- [ ] **Step 1: Create the component**

```astro
---
interface Props {
  tradition: string;
}
const { tradition } = Astro.props;
---
<aside class="lineage">
  <p class="lineage-label">Part of a tradition</p>
  <p class="lineage-tradition">{tradition}</p>
  <div class="lineage-body"><slot /></div>
</aside>

<style>
  .lineage {
    border-left: 2px solid var(--accent-2);
    padding: 0.25rem 0 0.25rem 1rem;
    margin: 1.5rem 0;
  }
  @media (min-width: 900px) {
    .lineage {
      float: right;
      width: 16rem;
      margin: 0.25rem 0 1rem 2rem;
    }
  }
  .lineage-label {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--ink-2);
    margin: 0;
  }
  .lineage-tradition {
    font-family: var(--font-display);
    font-size: var(--text-step-1);
    color: var(--accent-2);
    margin: 0.15rem 0 0.5rem;
    line-height: 1.05;
  }
  .lineage-body {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    line-height: 1.5;
    color: var(--ink);
  }
</style>
```

- [ ] **Step 2: Typecheck**

Run: `npm run check`
Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/primitives/Lineage.astro
git commit -m "feat(ui): add Lineage sidebar primitive for two-layer entries

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: ManualPage — pass section/status to nav, draft treatment, optional era

**Files:**
- Modify: `src/layouts/ManualPage.astro`

**Interfaces:**
- Consumes: `groupBySection` not needed here; uses `buildToc`/`adjacent` (unchanged). Reads `entry.data.status`.

- [ ] **Step 1: Include section/status in the navEntries mapping**

In `ManualPage.astro`, update the `.map` to populate the new required `NavEntry` fields:

```ts
const navEntries: NavEntry[] = all.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  section: e.data.section,
  order: e.data.order,
  status: e.data.status,
}));
```

- [ ] **Step 2: Pull `status` from frontmatter**

Change the destructure line to:

```ts
const { title, summary, era, chapter, type, status } = entry.data;
```

- [ ] **Step 3: Render the draft treatment**

Replace the `<header class="article-head">…</header>` block with:

```astro
      <header class="article-head">
        <p class="kicker">{chapter} · {type}</p>
        <h1>{title}</h1>
        {status === 'draft' && (
          <p class="draft-stamp">Draft · being written</p>
        )}
      </header>
      {status === 'draft' && (
        <p class="draft-note"><strong>This page will cover:</strong> {summary}</p>
      )}
```

- [ ] **Step 4: Add draft styles**

Inside the `<style>` block add:

```css
  .draft-stamp {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--accent);
    border: 1px solid var(--accent);
    display: inline-block;
    padding: 0.1rem 0.5rem;
    margin: 0.25rem 0 0;
  }
  .draft-note {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    color: var(--ink-2);
    border-top: 1px solid var(--ink-2);
    border-bottom: 1px solid var(--ink-2);
    padding: 0.75rem 0;
    margin: 1.5rem 0;
  }
```

- [ ] **Step 5: Typecheck**

Run: `npm run check`
Expected: 0 errors. (`eraVars(era)` already tolerates undefined from Task 1.)

- [ ] **Step 6: Commit**

```bash
git add src/layouts/ManualPage.astro
git commit -m "feat(layout): draft treatment + section-aware nav in ManualPage

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: Toc rail — group by section

**Files:**
- Modify: `src/components/Toc.astro`

**Interfaces:**
- Consumes: `groupBySection`, `SECTIONS`.

- [ ] **Step 1: Swap buildToc for groupBySection**

Replace the frontmatter mapping + `buildToc` call:

```ts
import { groupBySection, type NavEntry } from '../content/nav';
// ...
const navEntries: NavEntry[] = entries.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  section: e.data.section,
  order: e.data.order,
  status: e.data.status,
}));
const groups = groupBySection(navEntries);
```

- [ ] **Step 2: Render grouped list**

Replace the `<ol>…</ol>` block:

```astro
  {groups.map((g) => (
    <div class="toc-group">
      <p class="toc-label">{g.label}</p>
      <ol>
        {g.entries.map((e) => (
          <li aria-current={e.slug === current ? 'page' : undefined}>
            <a href={`${import.meta.env.BASE_URL}${e.slug}/`}>
              {e.title}{e.status === 'draft' && <span class="soon"> · soon</span>}
            </a>
          </li>
        ))}
      </ol>
    </div>
  ))}
```

Remove the now-unused standalone `<p class="toc-label">Contents</p>` line above the loop. Add to `<style>`:

```css
  .toc-group { margin-bottom: 1.25rem; }
  .soon { color: var(--ink-2); letter-spacing: 0.08em; }
```

- [ ] **Step 3: Typecheck**

Run: `npm run check`
Expected: 0 errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/Toc.astro
git commit -m "feat(nav): group the rail TOC by section

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 6: Homepage — project overview + section-grouped contents

**Files:**
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `groupBySection`, `type NavEntry`.

- [ ] **Step 1: Update the frontmatter mapping**

```ts
import { groupBySection, type NavEntry } from '../content/nav';
// ...
const navEntries: NavEntry[] = entries.map((e) => ({
  slug: e.id,
  title: e.data.title,
  chapter: e.data.chapter,
  section: e.data.section,
  order: e.data.order,
  status: e.data.status,
}));
const groups = groupBySection(navEntries);
```

- [ ] **Step 2: Add the overview block + grouped contents**

Replace the `<main class="home">…</main>` body. Keep the masthead `<p class="formno">` and `<h1>`. After the `<p class="lede">`, insert the overview, then render `groups`:

```astro
    <div class="overview">
      <p>This is a field guide to <strong>public propaganda</strong> — an artist's
      kind, made with a sly smile. Not the propaganda of states, but messages put
      into shared space to pull a neighborhood into making itself: posters on
      poles, paint on derelict signs, a wall that changes a hundred times.</p>
      <p>It is built from ten years of this work in West Seattle, but it is written
      for <strong>you</strong> — a neighbor, a casual activist, anyone who wants to
      leave a mark and give others skin in the game too. It explains what can be
      taken over, how, and how to keep it moving.</p>
      <p>Read it however you like. <em>The Story</em> is where the work came from.
      <em>The Practice</em> is how to do it. Each lesson is earned by something
      that actually happened on a specific corner.</p>
    </div>
    {groups.map((g) => (
      <section class="contents-group">
        <h2 class="section-head">{g.label}</h2>
        <ol class="contents">
          {g.entries.map((e) => (
            <li>
              <a href={`${base}${e.slug}/`}>
                <span class="ch">{e.chapter}</span>
                <span class="ti">{e.title}{e.status === 'draft' && <span class="soon"> · soon</span>}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    ))}
```

- [ ] **Step 3: Add styles**

In the `<style>` block add:

```css
  .overview { margin: 2rem 0 1rem; }
  .overview p { font-size: var(--text-step-0); line-height: 1.55; margin: 0 0 1rem; }
  .section-head {
    font-family: var(--font-mono);
    font-size: var(--text-step--1);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--accent-2);
    margin: 2.5rem 0 0.5rem;
  }
  .contents-group .contents { margin: 0; }
  .soon { color: var(--ink-2); font-family: var(--font-mono); font-size: var(--text-step--1); }
```

- [ ] **Step 4: Typecheck + visual smoke**

Run: `npm run check` (expect 0 errors), then `npm run build` (expect success).

- [ ] **Step 5: Commit**

```bash
git add src/pages/index.astro
git commit -m "feat(home): project overview + section-grouped contents

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 7: Zine pipeline — exclude drafts

**Files:**
- Modify: `scripts/zine/preprocess.mjs`
- Modify: `scripts/zine/preprocess.test.mjs`

**Interfaces:**
- Produces: `selectPrintable` drops pages where `data.printable === false` **or** `data.status === 'draft'`.

- [ ] **Step 1: Add a failing test**

In `scripts/zine/preprocess.test.mjs`, in the `selectPrintable` describe block, extend the fixture and add a case:

```js
  it('drops status:draft pages', () => {
    const withDraft = [
      { slug: 'a', data: { order: 1, status: 'published' }, body: '' },
      { slug: 'd', data: { order: 3, status: 'draft' }, body: '' },
    ];
    expect(selectPrintable(withDraft).map((p) => p.slug)).toEqual(['a']);
  });
```

- [ ] **Step 2: Run, expect FAIL**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL (draft page still included).

- [ ] **Step 3: Update the filter**

In `scripts/zine/preprocess.mjs`, change the filter line in `selectPrintable`:

```js
  const printable = pages.filter(
    (p) => p.data.printable !== false && p.data.status !== 'draft',
  );
```

- [ ] **Step 4: Run, expect PASS**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): exclude draft pages from the PDF

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 8: Polish existing chapters' prose

Light line-edits only; preserve voice and facts. Frontmatter already migrated in Task 1.

**Files:**
- Modify: `src/content/manual/01-mandate.md`
- Modify: `src/content/manual/02-poster-era.mdx`
- Modify: `src/content/manual/04-dealing-with-bills.md`

- [ ] **Step 1: Tighten prose**

Read each file. Make small clarity/flow edits only — no restructuring, no new facts. For `04-dealing-with-bills.md`, ensure the body reads naturally under the new title "How to Battle Bills" (e.g., the closing can nod to *battling* Bills with perseverance/whimsy). Optionally wrap the existing street quote in `01-mandate.md` — `'thanks for doing that…'` — only if a `PullQuote` import is added; otherwise leave as prose. Keep changes minimal.

- [ ] **Step 2: Typecheck**

Run: `npm run check`
Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/content/manual/01-mandate.md src/content/manual/02-poster-era.mdx src/content/manual/04-dealing-with-bills.md
git commit -m "docs(content): light prose polish on existing chapters

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 9: Foundations — "How to Read This Manual"

**Files:**
- Create: `src/content/manual/how-to-read.md`

**Frontmatter (exact):**

```yaml
---
title: "How to Read This Manual"
chapter: "Foundations"
section: foundations
order: 20
type: principle
tags: ["orientation", "how-to-read"]
summary: "Two axes — the story it came from, and the practice you can take with you — and how to dip in anywhere."
---
```

**Body beats** (compose in house voice; facts from research files 04/05 and the mandate):
- This is browsable, not front-to-back (Whole Earth Catalog spirit — `docs/research/04`).
- Two axes: **The Story** (Mike's ten years — context) and **The Practice** (transferable strategies). Each Practice entry is a *pattern* with a kind: lesson · story · how-to · principle.
- The two-layer idea: a lineage note ("part of a tradition") beside a specific West Seattle moment (`docs/research/05`).
- An invitation: take what's useful to your own block; this is meant to be copied.

- [ ] **Step 1: Write the page** (frontmatter above + ~150–250 words to the beats).
- [ ] **Step 2: Typecheck** — `npm run check` (0 errors).
- [ ] **Step 3: Commit**

```bash
git add src/content/manual/how-to-read.md
git commit -m "docs(content): add How to Read This Manual

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 10: The Story — land-use, mural, church pages

Three context pages, sourced strictly from the mandate timeline (`docs/01_mandate.md` §timeline + raw notes).

**Files:**
- Create: `src/content/manual/land-use-signs.md`
- Create: `src/content/manual/gas-station-mural.md`
- Create: `src/content/manual/admiral-church.md`

**Frontmatter (exact):**

`land-use-signs.md`:
```yaml
---
title: "The Land-Use Sign Takeover"
chapter: "The Story"
section: story
order: 120
era: land-use
type: story
tags: ["land-use", "history", "2021"]
summary: "Painting on government signs that had lost their function — starting with the derelict sign at West Seattle High School."
---
```

`gas-station-mural.md`:
```yaml
---
title: "The Gas Station Mural"
chapter: "The Story"
section: story
order: 130
era: mural
type: story
tags: ["mural", "history", "collaboration"]
summary: "A wall on California Ave SW, repainted over 100 times across two years, with more than 200 collaborators."
---
```

`admiral-church.md`:
```yaml
---
title: "The Admiral Church"
chapter: "The Story"
section: story
order: 140
era: church
type: story
tags: ["church", "history", "space"]
summary: "Becoming custodian of an abandoned church at California Ave SW & SW Hill St — art, music, and community events."
---
```

**Body facts allowed (from mandate; do not exceed):**
- Land-use: 2021–2023; first sign was the derelict "Land Use" sign in front of West Seattle High School (across from McDonald's); 8–9 signs total repurposed; met/collaborated with 7–8 people, 2 did a lot.
- Mural: 2022–2025; wall owned by a gas station on California Ave SW; 100+ iterations over ~2 years; 200+ collaborators each adding a stroke/letter/design; collaborators "stumble into it."
- Church: 2025–2026; abandoned Admiral Church at California Ave SW & SW Hill St; hosted art/music/community events; collaborated (e.g., vintage clothing sales); community praise.

- [ ] **Step 1: Write all three** (~120–200 words each, story voice, only the facts above).
- [ ] **Step 2: Typecheck** — `npm run check` (0 errors).
- [ ] **Step 3: Commit**

```bash
git add src/content/manual/land-use-signs.md src/content/manual/gas-station-mural.md src/content/manual/admiral-church.md
git commit -m "docs(content): add the three Story era pages

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 11: The Practice — four written exemplars (with Lineage sidebars)

MDX so each can embed `<Lineage>`. Each = lineage sidebar (1–2 sentences) + a West Seattle story that earns the principle.

**Files:**
- Create: `src/content/manual/wear-the-official-costume.mdx`
- Create: `src/content/manual/find-what-can-be-taken-over.mdx`
- Create: `src/content/manual/keep-it-moving.mdx`
- Create: `src/content/manual/keep-it-porous.mdx`

**Shared MDX import line (top of each, after frontmatter):**

```mdx
import Lineage from '../../components/primitives/Lineage.astro';
```

**Frontmatter + lineage + story spec for each:**

`wear-the-official-costume.mdx`:
```yaml
---
title: "Wear the Official Costume"
chapter: "The Practice"
section: practice
order: 220
era: land-use
type: principle
tags: ["official-form", "land-use", "detournement"]
summary: "An authoritative civic look is a costume anyone can wear — official form carrying an unofficial message."
---
```
- Lineage tradition: `"WPA posters · Détournement"`. Body: the WPA printed ~2 million civic posters in an official public style with no mandated look (`docs/research/01`); détournement is reusing an official visual language to carry a new meaning (`docs/research/02`).
- Story: the land-use signs — government documents that had lost their function, repainted so the official frame now carries the art (mandate timeline).

`find-what-can-be-taken-over.mdx`:
```yaml
---
title: "Find What Can Be Taken Over"
chapter: "The Practice"
section: practice
order: 230
era: land-use
type: how-to
tags: ["surfaces", "how-to", "psychogeography"]
summary: "How to spot a canvas — surfaces that have lost their function and corners nobody is defending."
---
```
- Lineage tradition: `"Situationist psychogeography"`. Body: reading specific corners by feel, treating the neighborhood itself as the medium (`docs/research/02`).
- Story/how-to: the pattern across Mike's work — a derelict sign, a gas-station wall, a boarded business, an abandoned church. A short checklist of what makes a surface available (lost function, low defense, public sightline). Keep the honesty note from `docs/research/03`: this sits at the renegade end, not sanctioned tactical urbanism.

`keep-it-moving.mdx`:
```yaml
---
title: "Keep It Moving"
chapter: "The Practice"
section: practice
order: 240
era: mural
type: principle
tags: ["iteration", "layering", "mural"]
summary: "Nothing is precious. Old messages become the backdrop for the next ones — the work breathes by being redone."
---
```
- Lineage tradition: `"Atelier Populaire · Tactical urbanism"`. Body: posters as disposable multiples, made fast and cheap (`docs/research/01`); the gesture is temporary on purpose (`docs/research/03`).
- Story: the gas-station mural turned 100+ times in two years; posters layered over old posters (mandate).

`keep-it-porous.mdx`:
```yaml
---
title: "Keep It Porous"
chapter: "The Practice"
section: practice
order: 250
era: poster
type: principle
tags: ["porous", "opaque", "interpretation"]
summary: "A single word, a phrase, a reference — spartan and open, so the neighborhood finishes the meaning."
---
```
- Lineage tradition: `"Relational / social-practice art"`. Body: the artwork is the social exchange it creates, not the object (`docs/research/02`).
- Story: opaque poster messages — a single word, a reference only some catch, people reading tarot-card meanings into the walls (mandate raw notes); the meaning lives in the back-and-forth.

- [ ] **Step 1: Write all four** (frontmatter + import + `<Lineage>` + ~150–250 words story each).
- [ ] **Step 2: Typecheck** — `npm run check` (0 errors).
- [ ] **Step 3: Build** — `npm run build` (success; confirms MDX + Lineage render).
- [ ] **Step 4: Commit**

```bash
git add src/content/manual/wear-the-official-costume.mdx src/content/manual/find-what-can-be-taken-over.mdx src/content/manual/keep-it-moving.mdx src/content/manual/keep-it-porous.mdx
git commit -m "docs(content): add four written Practice exemplars with lineage sidebars

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 12: The Practice — six draft scaffolds

Each is a `status: draft` stub: frontmatter + a one-line lineage hook comment in the body so a future author knows the intended source. No invented story content.

**Files:**
- Create: `src/content/manual/hand-over-the-brush.md`
- Create: `src/content/manual/cheap-fast-many.md`
- Create: `src/content/manual/wall-ask-a-question.md`
- Create: `src/content/manual/artwork-is-the-conversation.md`
- Create: `src/content/manual/win-over-gatekeepers.md`
- Create: `src/content/manual/document-that-you-exist.md`

**Frontmatter (exact) + body hook (a single italic line each):**

`hand-over-the-brush.md` — `order: 260`, `type: how-to`, `summary: "Getting people past 'what if I mess it up' and into the work — the fear, and how collaboration breaks it down."`, body: `*To write (with Mike): the paint-roller moment; why older men tighten up; how 200+ people came to add a stroke. Lineage: JR's Inside Out — participatory portraiture (docs/research/02).*`
`cheap-fast-many.md` — `order: 270`, `type: how-to`, `summary: "The economics of the multiple — why a photocopier beats a gallery for public reach."`, body: `*To write: the night-printing / postering routine. Lineage: Atelier Populaire — cheap, fast, anonymous, many (docs/research/01).*`
`wall-ask-a-question.md` — `order: 280`, `type: how-to`, `era: mural`, `summary: "Turn a wall or pole into a fill-in-the-blank invitation the neighborhood completes."`, body: `*To write: a wall/pole turned into a prompt. Lineage: Candy Chang's Before I Die — invitations scale (docs/research/03).*`
`artwork-is-the-conversation.md` — `order: 290`, `type: principle`, `summary: "The value isn't the object — it's the public back-and-forth it sets off."`, body: `*To write: the poster-pole layering / a specific exchange. Lineage: relational aesthetics (docs/research/02).*`
`win-over-gatekeepers.md` — `order: 300`, `type: lesson`, `summary: "Permits, owners, and institutions — how organization and a few letters move a 'no' to a 'yes'."`, body: `*To write: the church letters; the permitting/land-use beat; 'west seattle needs its own land trust'. Source: docs/01_mandate.md raw notes.*`
`document-that-you-exist.md` — `order: 310`, `type: how-to`, `summary: "Collect photos, videos, and the stories people tell about the work — proof you exist."`, body: `*To write: the documentation practice; collecting interpretations. Source: docs/01_mandate.md raw notes.*`

All six share: `chapter: "The Practice"`, `section: practice`, `status: draft`, `tags: []` (or a couple relevant), and a `summary` as above.

- [ ] **Step 1: Create all six stubs** with the exact frontmatter (include `status: draft`).
- [ ] **Step 2: Typecheck** — `npm run check` (0 errors).
- [ ] **Step 3: Build** — `npm run build`; confirm drafts render with the "being written" stamp and show "· soon" in the TOC.
- [ ] **Step 4: Commit**

```bash
git add src/content/manual/hand-over-the-brush.md src/content/manual/cheap-fast-many.md src/content/manual/wall-ask-a-question.md src/content/manual/artwork-is-the-conversation.md src/content/manual/win-over-gatekeepers.md src/content/manual/document-that-you-exist.md
git commit -m "docs(content): scaffold six draft Practice pages

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 13: Lineage & Reference pages

**Files:**
- Create: `src/content/manual/the-tradition.md`
- Create: `src/content/manual/sources-and-colophon.md`

**Frontmatter (exact):**

`the-tradition.md`:
```yaml
---
title: "The Tradition We're Part Of"
chapter: "Lineage & Reference"
section: reference
order: 410
type: principle
tags: ["lineage", "history"]
summary: "Three lineages this work belongs to — propaganda & poster history, art-activism & street art, and placemaking."
---
```
- Body: distill `docs/research/README.md`'s three lineages into a few short paragraphs in house voice — the official-form backbone (WPA, Emory Douglas, Atelier Populaire), the mischief lineage (détournement, culture jamming, Situationists, relational art), the community-invitation angle (Candy Chang, PPS, tactical urbanism). Include the honesty note: this work sits closer to the renegade end than sanctioned tactical urbanism (`docs/research/03`). Non-partisan, method over campaigns.

`sources-and-colophon.md`:
```yaml
---
title: "Sources & Colophon"
chapter: "Lineage & Reference"
section: reference
order: 420
type: lesson
tags: ["sources", "colophon"]
summary: "Where the research came from, and how this manual is made."
---
```
- Body: a short sources note pointing to the research folder (the five deep dives + `sources.md`), and a colophon — built with Astro, set in Archivo Black / Spectral / Space Mono, printable as a half-letter zine. Keep it brief.

- [ ] **Step 1: Write both pages.**
- [ ] **Step 2: Typecheck** — `npm run check` (0 errors).
- [ ] **Step 3: Commit**

```bash
git add src/content/manual/the-tradition.md src/content/manual/sources-and-colophon.md
git commit -m "docs(content): add lineage and sources/colophon reference pages

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 14: `CLAUDE.md`

**Files:**
- Create: `CLAUDE.md` (repo root)

- [ ] **Step 1: Write CLAUDE.md** covering, concisely:
  - **What this is:** a markdown-first manual for community "propaganda" art; the strategy-spine idea (foundations → story → practice → reference); link `docs/superpowers/specs/2026-06-25-content-structure-and-onboarding-design.md` and `docs/01_mandate.md` + `docs/research/`.
  - **Stack & commands:** Astro 5 / React islands / Tailwind v4 / Motion / Vitest; `npm run dev | test | check | build | pdf`. Dev URL `http://localhost:4321/bearisland-manual/`.
  - **Content authoring:** files in `src/content/manual/*.md(x)`; full frontmatter schema (`title`, `chapter`, `section`, `order`, `era?`, `type`, `tags`, `summary`, `status`, `printable`); `section` groups, `type` is the module kind; descriptive kebab-case filenames, `order` spaced by 10s.
  - **Two-layer Practice pattern:** use `<Lineage tradition="…">` (MDX) — a short lineage note beside a specific West Seattle story.
  - **Drafts:** `status: draft` renders a "being written" stamp, shows "· soon" in nav, and is excluded from the zine.
  - **Theme rule:** all color/font via `src/theme/` tokens — never hardcode.
  - **Interactives:** registry in `src/interactives/`, embed with `<Interactive name="…" />`, add a zine caption in `scripts/zine/interactives.json`.
  - **Zine:** `npm run pdf` → `print/manual.pdf`; tune `scripts/zine/zine.config.json`.
  - **Voice / house rules:** first-person; specific over abstract; every lesson earned by a real West Seattle moment; official-looking but whimsical; non-partisan; facts only from `docs/01_mandate.md` + `docs/research/` — never invent Mike's history.
  - **Tests:** pure logic only (`src/content/nav.ts`, `src/theme/`, `scripts/zine/preprocess.mjs`); run `npm test`.
  - **Commits:** authored as `vlandham`; feature branch → merge to `main`; Pages deploy on push to `main`.

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: add CLAUDE.md onboarding guide

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 15: Clean up `docs/01_mandate.md`

Light edit; keep it the human source-of-truth doc, separate from site content.

**Files:**
- Modify: `docs/01_mandate.md`

- [ ] **Step 1: Tidy prose** — tighten the Introduction/timeline/lessons sections for clarity (no fact changes), and reformat the trailing "Raw Notes" into a clearly-labeled, lightly-organized "Source notes (unedited)" section so it reads as captured-but-raw rather than abandoned. Do not delete content or invent facts.
- [ ] **Step 2: Commit**

```bash
git add docs/01_mandate.md
git commit -m "docs: tidy mandate source doc and label raw source notes

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 16: Final verification

**Files:** none (verification only).

- [ ] **Step 1: Full test suite** — `npm test` → all pass.
- [ ] **Step 2: Typecheck** — `npm run check` → 0 errors.
- [ ] **Step 3: Build** — `npm run build` → success.
- [ ] **Step 4: Zine** — `npm run pdf` → succeeds; page count equals the number of **non-draft** pages (drafts excluded).
- [ ] **Step 5: Manual smoke (optional)** — `npm run dev`, confirm: homepage shows overview + four section groups; a Practice exemplar shows a floating Lineage sidebar; a draft page shows the "being written" stamp and "· soon" in the TOC.
- [ ] **Step 6:** If anything fails, fix and re-run before handoff.

---

## Notes for the implementer

- Tasks 1–7 are engineering (TDD where logic exists); 8–15 are content/docs; 16 verifies.
- Do Task 1 first — every content file depends on the new schema; Task 3 (Lineage) before Task 11.
- Never hardcode color/font; never invent facts beyond `docs/01_mandate.md` + `docs/research/`.
