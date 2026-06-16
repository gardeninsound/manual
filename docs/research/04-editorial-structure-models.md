# Deep Dive 04 — Editorial & Structural Models

How to organize many small entries into one cohesive object. Three proven models
surfaced; the first is the most directly applicable. Claims confirmed by 3-vote
verification.

---

## Beautiful Trouble — pattern language *(the model to adopt)*

- A "toolbox for revolution" built as a **pattern language**, after
  **Christopher Alexander's *A Pattern Language* (1977)**.
- Organized into **~five modular, cross-linked content types** — tactics,
  principles, theories, case studies, and practitioners — that reference each
  other rather than reading linearly.

**Why this matters for the manual.** The manual is *already ~90% a pattern
language*: the `type` field — `lesson` · `story` · `how-to` · `principle` — is a
set of module kinds. The cohesive upgrade is small:

1. Keep `type` as the **module kind** and `era` as the **narrative spine**.
2. Add **explicit cross-links** between entries ("see also: *Don't Be a Bill* ·
   principle: *skin in the game*"). A small reusable "see also" component.
3. Add a short **"How to read this manual"** front page describing the two axes.

Sources: beautifultrouble.org (primary), resilience.org (primary).

---

## Whole Earth Catalog — the browsable catalog feel

- A curated **"access to tools"** catalog: many small entries, strong index,
  designed for **serendipitous browsing** over front-to-back reading.

**→ apply.** Treat the manual as browsable: a strong index/TOC, entries that
reward dipping in anywhere, and curation (a point of view about *what's worth
including*) as the editorial glue.

Source: en.wikipedia.org/wiki/Whole_Earth_Catalog (secondary).

---

## *Extra Bold* — mixed forms, one consistent system

- A field guide for designers that **mixes manifesto + interviews + how-to +
  biography** in a single book without feeling scattered.

**→ apply.** Proof you can interleave registers (story, instruction, principle,
profile) *as long as the page system is consistent*. The cohesion comes from a
repeated visual/structural template, not from uniform content.

Source: encyclopedia.design (blog).

---

## Recommended structure for the Bear Island Manual

```
Front matter
  • Why we make propaganda (existing mandate)   ← manifesto / principle
  • How to read this manual                      ← the two-axis explainer

Spine: by ERA (chronological narrative)
  Poster era      → entries (story / how-to / principle / lesson)
  Land-use era    → entries
  Mural era       → entries
  Church era      → entries

Each entry = one PATTERN
  • title + type chip (story / how-to / principle / lesson)
  • optional lineage sidebar ("part of a tradition called X")
  • the West Seattle story in the author's voice
  • "see also" cross-links to related patterns

Back matter
  • Index (browsable, Whole-Earth style)
  • Lineage / sources (this research folder, distilled)
  • Colophon
```

---

## Cross-links

- The "lineage sidebar + personal story" two-layer entry is detailed in
  [`05-personal-voice-and-narrative.md`](05-personal-voice-and-narrative.md).
