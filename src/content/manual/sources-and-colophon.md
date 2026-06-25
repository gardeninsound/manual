---
title: "Sources & Colophon"
chapter: "Lineage & Reference"
section: reference
order: 420
type: lesson
tags: ["sources", "colophon"]
summary: "Where the research came from, and how this manual is made."
---

## Sources

The research that informs this manual lives in `docs/research/` — five deep
dives and a sources list, compiled from a broad survey of public-engagement and
art-activism literature.

- **01:** Propaganda & poster history (WPA, Emory Douglas, Atelier Populaire)
- **02:** Art-activism & street art (détournement, Situationists, relational aesthetics, JR)
- **03:** Placemaking & civic engagement (Candy Chang, Project for Public Spaces, tactical urbanism)
- **04:** Editorial & structural models (Beautiful Trouble, *Whole Earth Catalog*, *Extra Bold*)
- **05:** Personal narrative within a lineage (Lynda Barry, single-author identity, the two-layer entry)

`sources.md` in that folder lists every cited source with its quality and angle
— 25 sources fetched, 119 claims extracted, 24 confirmed by adversarial
verification, 1 refuted (see the tactical urbanism entry in file 03 for details).

All facts about the artist's ten-year practice in West Seattle come from
`docs/01_mandate.md` — the human source-of-truth document, authored by the
artist. Do not invent dates, names, counts, or events beyond what that document
records.

## Colophon

This manual is built with Astro 5, using React islands for interactive
components and Tailwind for layout. It is typeset in Archivo Black for display,
Spectral for body, and Space Mono for UI and captions.

It can be printed as a half-letter zine: `npm run pdf` produces `print/manual.pdf`.
Draft pages are excluded from the print output.

The project lives at `/Users/jvallandingham/code/docs/propaganda_manual` and
deploys to GitHub Pages on push to `main`.
