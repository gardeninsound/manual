# Manual for Public Propaganda

A markdown-first, multi-page reference manual documenting ten years of community
"propaganda" art in West Seattle. Official looking, still whimsical.

## Stack
Astro · React islands · Tailwind v4 (swappable theme tokens) · Motion · Vitest ·
GitHub Pages. Design: `docs/superpowers/specs/`. Plans: `docs/superpowers/plans/`.

## Develop
```bash
npm install
npm run dev      # http://localhost:4321/bearisland-manual/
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
`astro.config.mjs` must match the repo name (`/bearisland-manual/`). Enable Pages
with Source = "GitHub Actions".
