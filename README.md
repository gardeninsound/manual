# Manual for Public Propaganda

A markdown-first, multi-page reference manual documenting ten years of community
"propaganda" art in West Seattle. Official looking, still whimsical.

## Stack
Astro · React islands · Tailwind v4 (swappable theme tokens) · Motion · Vitest ·
GitHub Pages. Design: `docs/superpowers/specs/`. Plans: `docs/superpowers/plans/`.

## Develop
```bash
npm install
npm run dev      # http://localhost:4321/
npm test         # unit tests (pure logic)
npm run check    # astro check + tsc --noEmit
npm run build    # static build to dist/
```

## Adding a page
1. Add `src/content/manual/<nn>-<slug>.md` with frontmatter
   (`title`, `chapter`, `order`, `era`, `type`, `tags`, `summary`).
2. It appears in the TOC automatically, ordered by `order`.

## Zine PDF export
Render the manual to a half-letter (5.5×8.5in) PDF for zine printing:
```bash
brew install pandoc typst   # one-time
npm run pdf                  # writes print/manual.pdf
```
Tune page size, margins, fonts, and the colophon in `scripts/zine/zine.config.json`.
Interactive islands are replaced with a caption + live URL + QR code (captions in
`scripts/zine/interactives.json`). The output is plain reader-order pages — impose
it into a foldable booklet with Spectrolite.

## Theming
All look-and-feel lives in `src/theme/` (`themes.ts`, `eras.ts`). Change the look
by editing tokens — never hardcode color/font in components.

## Deploy
Push to `main` → GitHub Pages via `.github/workflows/deploy.yml`, served at
https://manual.gardeninsound.org. The custom domain is set in the repo's Pages
settings (Source = "GitHub Actions"), with a DNS CNAME record `manual` →
`gardeninsound.github.io`. Because the site lives at the domain root, `base` in
`astro.config.mjs` is `/`.
