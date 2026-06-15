# Zine PDF Export Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone Node pipeline that renders the Astro `manual` content collection into a clean half-letter (5.5×8.5in) PDF via Pandoc → Typst, ready for Spectrolite zine imposition.

**Architecture:** A Node orchestrator (`scripts/zine/build.mjs`) collects markdown/MDX from the content collection, runs it through pure, unit-tested preprocessing transforms (`scripts/zine/preprocess.mjs`) that strip MDX and convert `<Interactive>` islands into caption + URL + QR blocks, assembles one combined markdown document, and renders it with a single `pandoc --pdf-engine=typst` call using a custom Typst template for cover/TOC/colophon and page geometry.

**Tech Stack:** Node 22 (ESM `.mjs`), vitest, `gray-matter`, `qrcode`, system binaries `pandoc` + `typst`.

---

## File Structure

- `scripts/zine/preprocess.mjs` — pure transforms (frontmatter, MDX cleaning, interactive → caption/URL/QR, page render). No filesystem or binary I/O.
- `scripts/zine/preprocess.test.mjs` — vitest unit tests for every pure transform.
- `scripts/zine/build.mjs` — orchestrator: collect files, run transforms, generate QR PNGs, assemble combined markdown, invoke pandoc, verify output.
- `scripts/zine/zine.config.json` — page size, margins, fonts, title, colophon, site/base URL.
- `scripts/zine/interactives.json` — interactive `name` → human caption map.
- `scripts/zine/template.typ` — pandoc Typst template (cover, TOC, colophon, page geometry, type styles).
- `package.json` — add `pdf` script + `gray-matter`, `qrcode` dev deps.
- `vitest.config.ts` — widen `include` to pick up `scripts/**/*.test.mjs`.
- `.gitignore` — add `print/`.

---

## Task 1: Scaffolding (deps, config, gitignore, npm script, vitest include)

**Files:**
- Modify: `package.json`
- Modify: `vitest.config.ts`
- Modify: `.gitignore`
- Create: `scripts/zine/zine.config.json`
- Create: `scripts/zine/interactives.json`

- [ ] **Step 1: Install dev dependencies**

Run:
```bash
npm install --save-dev gray-matter qrcode
```
Expected: both packages added to `devDependencies` in `package.json`, no errors.

- [ ] **Step 2: Add the `pdf` npm script**

In `package.json`, add to the `scripts` object (after `"check"`):
```json
    "pdf": "node scripts/zine/build.mjs"
```

- [ ] **Step 3: Widen vitest include**

In `vitest.config.ts`, replace the `include` line so it reads:
```ts
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
```

- [ ] **Step 4: Ignore the output directory**

Append to `.gitignore`:
```
print/
```

- [ ] **Step 5: Create the zine config**

Create `scripts/zine/zine.config.json`:
```json
{
  "title": "The Bear Island Propaganda Manual",
  "page": { "width": "5.5in", "height": "8.5in" },
  "margin": { "top": "0.4in", "bottom": "0.5in", "left": "0.7in", "right": "0.7in" },
  "fonts": { "body": "Spectral", "heading": "Archivo Black", "mono": "Space Mono" },
  "site": "https://vallandingham.me",
  "base": "/bearisland-manual/",
  "colophon": "The Bear Island Propaganda Manual — made in West Seattle. Generated {date}. https://vallandingham.me/bearisland-manual/"
}
```

- [ ] **Step 6: Create the interactives caption map**

Create `scripts/zine/interactives.json`:
```json
{
  "poster-pole": "The poster pole — type a message and put it up, then layer another over it."
}
```

- [ ] **Step 7: Verify the test runner still passes**

Run: `npm test`
Expected: existing `nav` tests PASS; no errors from the widened include (no `scripts/**` tests exist yet).

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json vitest.config.ts .gitignore scripts/zine/zine.config.json scripts/zine/interactives.json
git commit -m "chore(zine): scaffold PDF export config and deps"
```

---

## Task 2: URL + caption helpers

**Files:**
- Create: `scripts/zine/preprocess.mjs`
- Test: `scripts/zine/preprocess.test.mjs`

- [ ] **Step 1: Write the failing tests**

Create `scripts/zine/preprocess.test.mjs`:
```js
import { describe, it, expect } from 'vitest';
import { interactiveUrl, humanizeCaption } from './preprocess.mjs';

describe('interactiveUrl', () => {
  it('joins site, base, and lab route with one slash each', () => {
    expect(interactiveUrl('poster-pole', 'https://vallandingham.me', '/bearisland-manual/'))
      .toBe('https://vallandingham.me/bearisland-manual/lab/poster-pole');
  });

  it('normalizes a base without surrounding slashes', () => {
    expect(interactiveUrl('poster-pole', 'https://vallandingham.me/', 'bearisland-manual'))
      .toBe('https://vallandingham.me/bearisland-manual/lab/poster-pole');
  });
});

describe('humanizeCaption', () => {
  it('turns a kebab name into a capitalized phrase', () => {
    expect(humanizeCaption('poster-pole')).toBe('Poster pole');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL — cannot resolve `./preprocess.mjs` / exports undefined.

- [ ] **Step 3: Implement the helpers**

Create `scripts/zine/preprocess.mjs`:
```js
/** Build the live URL for an interactive island from its name. */
export function interactiveUrl(name, site, base) {
  const cleanSite = site.replace(/\/+$/, '');
  const cleanBase = `/${base.replace(/^\/+|\/+$/g, '')}/`;
  return `${cleanSite}${cleanBase}lab/${name}`;
}

/** Fallback caption: "poster-pole" -> "Poster pole". */
export function humanizeCaption(name) {
  const words = name.split(/[-_]+/).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): interactive URL and caption helpers"
```

---

## Task 3: Frontmatter parsing + printable selection

**Files:**
- Modify: `scripts/zine/preprocess.mjs`
- Test: `scripts/zine/preprocess.test.mjs`

- [ ] **Step 1: Write the failing tests**

Append to `scripts/zine/preprocess.test.mjs`:
```js
import { parseFrontmatter, selectPrintable } from './preprocess.mjs';

describe('parseFrontmatter', () => {
  it('separates frontmatter data from the body', () => {
    const raw = '---\ntitle: Hi\norder: 2\n---\nBody text\n';
    const { data, body } = parseFrontmatter(raw);
    expect(data.title).toBe('Hi');
    expect(data.order).toBe(2);
    expect(body.trim()).toBe('Body text');
  });
});

describe('selectPrintable', () => {
  const pages = [
    { slug: 'c', data: { order: 3 }, body: '' },
    { slug: 'a', data: { order: 1 }, body: '' },
    { slug: 'b', data: { order: 2, printable: false }, body: '' },
  ];

  it('drops printable:false and sorts by order', () => {
    expect(selectPrintable(pages).map((p) => p.slug)).toEqual(['a', 'c']);
  });

  it('treats missing printable as true', () => {
    expect(selectPrintable(pages).every((p) => p.data.printable !== false)).toBe(true);
  });

  it('does not mutate the input array', () => {
    const copy = [...pages];
    selectPrintable(pages);
    expect(pages).toEqual(copy);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL — `parseFrontmatter` / `selectPrintable` are not exported.

- [ ] **Step 3: Implement the functions**

Add to the top of `scripts/zine/preprocess.mjs`:
```js
import matter from 'gray-matter';
```
Add these exports to `scripts/zine/preprocess.mjs`:
```js
/** Parse a raw markdown/MDX string into { data, body }. */
export function parseFrontmatter(raw) {
  const { data, content } = matter(raw);
  return { data, body: content };
}

/** Keep printable pages (printable !== false), sorted by ascending order. */
export function selectPrintable(pages) {
  return pages
    .filter((p) => p.data.printable !== false)
    .sort((a, b) => a.data.order - b.data.order);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS (all tests so far).

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): frontmatter parsing and printable selection"
```

---

## Task 4: MDX cleaning (imports + stray JSX)

**Files:**
- Modify: `scripts/zine/preprocess.mjs`
- Test: `scripts/zine/preprocess.test.mjs`

- [ ] **Step 1: Write the failing tests**

Append to `scripts/zine/preprocess.test.mjs`:
```js
import { stripImports, stripStrayJsx } from './preprocess.mjs';

describe('stripImports', () => {
  it('removes ESM import lines but keeps prose', () => {
    const body = "import Foo from '../x.astro';\n\nReal text.\n";
    expect(stripImports(body).trim()).toBe('Real text.');
  });
});

describe('stripStrayJsx', () => {
  it('removes a self-closing component tag and records a warning', () => {
    const { body, warnings } = stripStrayJsx('Before\n\n<Gallery id="x" />\n\nAfter');
    expect(body).not.toContain('<Gallery');
    expect(warnings).toContain('Gallery');
  });

  it('leaves lowercase HTML tags untouched', () => {
    const { body, warnings } = stripStrayJsx('Line one<br />line two');
    expect(body).toContain('<br />');
    expect(warnings).toEqual([]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL — `stripImports` / `stripStrayJsx` not exported.

- [ ] **Step 3: Implement the functions**

Add to `scripts/zine/preprocess.mjs`:
```js
/** Remove ESM `import ... ;` lines (MDX leftovers). */
export function stripImports(body) {
  return body.replace(/^\s*import\s.+?;?\s*$/gm, '');
}

/** Remove remaining capitalized JSX component tags; return removed tag names. */
export function stripStrayJsx(body) {
  const warnings = [];
  const cleaned = body.replace(/<\/?([A-Z][A-Za-z0-9]*)\b[^>]*>/g, (_, tag) => {
    if (!warnings.includes(tag)) warnings.push(tag);
    return '';
  });
  return { body: cleaned, warnings };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): strip MDX imports and stray JSX"
```

---

## Task 5: Interactive → caption/URL/QR transform

**Files:**
- Modify: `scripts/zine/preprocess.mjs`
- Test: `scripts/zine/preprocess.test.mjs`

- [ ] **Step 1: Write the failing tests**

Append to `scripts/zine/preprocess.test.mjs`:
```js
import { transformInteractives } from './preprocess.mjs';

const opts = {
  captions: { 'poster-pole': 'The poster pole.' },
  site: 'https://vallandingham.me',
  base: '/bearisland-manual/',
  qrDir: 'qr',
};

describe('transformInteractives', () => {
  it('replaces an island with a caption block and records its use', () => {
    const { body, used } = transformInteractives(
      'Intro\n\n<Interactive name="poster-pole" />\n\nOutro',
      opts,
    );
    expect(body).not.toContain('<Interactive');
    expect(body).toContain('The poster pole.');
    expect(body).toContain('https://vallandingham.me/bearisland-manual/lab/poster-pole');
    expect(body).toContain('qr/poster-pole.png');
    expect(used).toEqual([
      {
        name: 'poster-pole',
        caption: 'The poster pole.',
        url: 'https://vallandingham.me/bearisland-manual/lab/poster-pole',
        qrFile: 'qr/poster-pole.png',
      },
    ]);
  });

  it('falls back to a humanized caption for unknown names', () => {
    const { body, used } = transformInteractives('<Interactive name="map-thing" />', opts);
    expect(body).toContain('Map thing');
    expect(used[0].caption).toBe('Map thing');
  });

  it('returns an empty used list when there are no islands', () => {
    const { used } = transformInteractives('Just prose.', opts);
    expect(used).toEqual([]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL — `transformInteractives` not exported.

- [ ] **Step 3: Implement the transform**

Add to `scripts/zine/preprocess.mjs`:
```js
/**
 * Replace each <Interactive name="X" /> with a blockquote caption block
 * (caption + live URL + QR image) and return the list of islands used.
 * Pure: does not generate the QR files, only references their paths.
 */
export function transformInteractives(body, { captions, site, base, qrDir }) {
  const used = [];
  const re = /<Interactive\s+name=["']([^"']+)["'][^>]*\/>/g;
  const out = body.replace(re, (_, name) => {
    const caption = captions[name] ?? humanizeCaption(name);
    const url = interactiveUrl(name, site, base);
    const qrFile = `${qrDir}/${name}.png`;
    used.push({ name, caption, url, qrFile });
    return [
      `> **▶ ${caption}**`,
      `>`,
      `> Live version: ${url}`,
      `>`,
      `> ![](${qrFile}){width=0.9in}`,
    ].join('\n');
  });
  return { body: out, used };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): transform interactive islands into caption blocks"
```

---

## Task 6: Page render (title heading + clean body)

**Files:**
- Modify: `scripts/zine/preprocess.mjs`
- Test: `scripts/zine/preprocess.test.mjs`

- [ ] **Step 1: Write the failing test**

Append to `scripts/zine/preprocess.test.mjs`:
```js
import { renderPage } from './preprocess.mjs';

describe('renderPage', () => {
  it('prepends the title as an H1 and trims the body', () => {
    const md = renderPage({ data: { title: 'The Poster Era' }, body: '\n\nHello.\n\n' });
    expect(md).toBe('# The Poster Era\n\nHello.\n');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: FAIL — `renderPage` not exported.

- [ ] **Step 3: Implement renderPage**

Add to `scripts/zine/preprocess.mjs`:
```js
/** Render a page to markdown: title as H1 heading, then the cleaned body. */
export function renderPage({ data, body }) {
  return `# ${data.title}\n\n${body.trim()}\n`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run scripts/zine/preprocess.test.mjs`
Expected: PASS — full suite green.

- [ ] **Step 5: Commit**

```bash
git add scripts/zine/preprocess.mjs scripts/zine/preprocess.test.mjs
git commit -m "feat(zine): render page markdown with title heading"
```

---

## Task 7: Typst template

**Files:**
- Create: `scripts/zine/template.typ`

This is a pandoc Typst template. Pandoc substitutes `$var$` placeholders (the
page-geometry values are passed as `-V` variables in Task 8) and replaces
`$body$` with the converted content. The literal Typst below uses no `$…$` math,
so there is no conflict with pandoc's delimiters.

- [ ] **Step 1: Create the template**

Create `scripts/zine/template.typ`:
```typst
#set document(title: "$title$")

#set page(
  width: $pagewidth$,
  height: $pageheight$,
  margin: (top: $margintop$, bottom: $marginbottom$, left: $marginleft$, right: $marginright$),
  numbering: "1",
)

#set text(font: "$bodyfont$", size: 10pt, lang: "en")
#set par(justify: true, leading: 0.62em)
#show heading: set text(font: "$headingfont$", weight: "regular")
#show raw: set text(font: "$monofont$")
#show heading.where(level: 1): it => { pagebreak(weak: true); v(0.5em); it; v(0.6em) }

// --- Cover ---
#page(numbering: none)[
  #align(center + horizon)[
    #text(font: "$headingfont$", size: 26pt)[$title$]
  ]
]

// --- Table of contents ---
#page(numbering: none)[
  #text(font: "$headingfont$", size: 16pt)[Contents]
  #v(0.6em)
  #outline(title: none, depth: 1)
]

// --- Body ---
$body$

// --- Colophon ---
#pagebreak()
#page(numbering: none)[
  #align(center + horizon)[
    #text(size: 9pt, style: "italic")[$colophon$]
  ]
]
```

- [ ] **Step 2: Commit**

```bash
git add scripts/zine/template.typ
git commit -m "feat(zine): Typst template with cover, TOC, and colophon"
```

---

## Task 8: Orchestrator (`build.mjs`)

**Files:**
- Create: `scripts/zine/build.mjs`

This module does the file/binary I/O and is verified by the end-to-end run in
Task 9 (it composes the already-tested pure transforms).

- [ ] **Step 1: Write the orchestrator**

Create `scripts/zine/build.mjs`:
```js
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import QRCode from 'qrcode';
import {
  parseFrontmatter,
  selectPrintable,
  stripImports,
  stripStrayJsx,
  transformInteractives,
  renderPage,
} from './preprocess.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const contentDir = join(repoRoot, 'src/content/manual');
const outDir = join(repoRoot, 'print');
const buildDir = join(outDir, 'build');
const qrDir = 'qr'; // relative path used inside the markdown / pandoc cwd

const DEFAULTS = {
  title: 'Manual',
  page: { width: '5.5in', height: '8.5in' },
  margin: { top: '0.4in', bottom: '0.5in', left: '0.7in', right: '0.7in' },
  fonts: { body: 'Spectral', heading: 'Archivo Black', mono: 'Space Mono' },
  site: 'https://example.com',
  base: '/',
  colophon: 'Generated {date}',
};

function loadJson(path, fallback) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
}

function requireBinary(name) {
  try {
    execFileSync(name, ['--version'], { stdio: 'ignore' });
  } catch {
    throw new Error(`Missing required binary "${name}". Install with: brew install pandoc typst`);
  }
}

async function main() {
  requireBinary('pandoc');
  requireBinary('typst');

  const config = { ...DEFAULTS, ...loadJson(join(here, 'zine.config.json'), {}) };
  const captions = loadJson(join(here, 'interactives.json'), {});

  // Collect
  const files = readdirSync(contentDir).filter((f) => /\.(md|mdx)$/.test(f));
  const pages = files.map((file) => {
    const raw = readFileSync(join(contentDir, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    return { slug: file.replace(/\.(md|mdx)$/, ''), data, body };
  });

  const printable = selectPrintable(pages);
  if (printable.length === 0) throw new Error('No printable pages found in src/content/manual.');

  // Preprocess
  const allUsed = [];
  const chunks = printable.map((page) => {
    const noImports = stripImports(page.body);
    const { body: withCaptions, used } = transformInteractives(noImports, {
      captions,
      site: config.site,
      base: config.base,
      qrDir,
    });
    const { body: clean, warnings } = stripStrayJsx(withCaptions);
    for (const w of warnings) console.warn(`  ! stripped <${w}> from ${page.slug}`);
    allUsed.push(...used);
    return renderPage({ data: page.data, body: clean });
  });

  // Reset build dir + generate QR PNGs
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(buildDir, qrDir), { recursive: true });
  for (const u of allUsed) {
    await QRCode.toFile(join(buildDir, u.qrFile), u.url, { margin: 1, width: 300 });
  }

  // Assemble combined markdown
  const combined = chunks.join('\n\n');
  const combinedPath = join(buildDir, 'combined.md');
  writeFileSync(combinedPath, combined, 'utf8');

  // Render
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const pdfPath = join(outDir, 'manual.pdf');
  const v = (k, val) => ['-V', `${k}=${val}`];
  const args = [
    'combined.md',
    '--pdf-engine=typst',
    '--template', join(here, 'template.typ'),
    ...v('title', config.title),
    ...v('pagewidth', config.page.width),
    ...v('pageheight', config.page.height),
    ...v('margintop', config.margin.top),
    ...v('marginbottom', config.margin.bottom),
    ...v('marginleft', config.margin.left),
    ...v('marginright', config.margin.right),
    ...v('bodyfont', config.fonts.body),
    ...v('headingfont', config.fonts.heading),
    ...v('monofont', config.fonts.mono),
    ...v('colophon', config.colophon.replace('{date}', date)),
    '-o', pdfPath,
  ];
  execFileSync('pandoc', args, { cwd: buildDir, stdio: 'inherit' });

  // Verify
  if (!existsSync(pdfPath) || statSync(pdfPath).size === 0) {
    throw new Error('pandoc ran but produced no PDF output.');
  }
  console.log(`\n✓ Wrote ${pdfPath} (${printable.length} pages, ${allUsed.length} interactives)`);
}

main().catch((err) => {
  console.error(`\n✗ ${err.message}`);
  process.exit(1);
});
```

- [ ] **Step 2: Commit**

```bash
git add scripts/zine/build.mjs
git commit -m "feat(zine): orchestrator that renders the manual to PDF"
```

---

## Task 9: End-to-end run + README note

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Install the system binaries (if not present)**

Run:
```bash
command -v pandoc >/dev/null || brew install pandoc
command -v typst  >/dev/null || brew install typst
```
Expected: both binaries available on PATH.

- [ ] **Step 2: Run the full pipeline**

Run: `npm run pdf`
Expected: console shows any stripped-tag warnings, then
`✓ Wrote .../print/manual.pdf (N pages, 1 interactives)`. No error exit.

- [ ] **Step 3: Sanity-check the output**

Run:
```bash
ls -la print/manual.pdf && ls print/build/qr/
```
Expected: `print/manual.pdf` exists and is non-empty; `print/build/qr/poster-pole.png` exists. Open `print/manual.pdf` and confirm: cover page with the title, a Contents page, each chapter starting on its own page, the poster-pole caption block with URL + QR, and a colophon on the last page. Confirm page size is 5.5×8.5in.

- [ ] **Step 4: Document the command in the README**

Add a section to `README.md`:
```markdown
## Zine PDF export

Render the manual to a half-letter (5.5×8.5in) PDF for zine printing:

```bash
brew install pandoc typst   # one-time
npm run pdf                 # writes print/manual.pdf
```

Tune page size, margins, fonts, and the colophon in `scripts/zine/zine.config.json`.
Interactive islands are replaced with a caption + live URL + QR code (captions in
`scripts/zine/interactives.json`). The output is plain reader-order pages — impose
it into a foldable booklet with Spectrolite.
```

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs(zine): document the PDF export command"
```

---

## Self-Review Notes

- **Spec coverage:** one whole-manual PDF (Task 8 assembly); clean print via Pandoc→Typst (Tasks 7–8); cover/TOC/colophon (Task 7 template); interactive→caption/URL/QR (Task 5 + QR generation in Task 8); flexible config (Task 1 + `-V` injection in Task 8); printable filter + order sort (Task 3); MDX cleaning (Task 4); unit tests for all pure transforms (Tasks 2–6); binary/no-page/missing-config error handling and non-empty output check (Task 8); `npm run pdf` entry + `print/` gitignore (Task 1); README (Task 9). All spec sections map to a task.
- **Type/name consistency:** transform `used` objects carry `{ name, caption, url, qrFile }`, consumed identically in Task 8. `qrDir` is the literal `'qr'` in both the transform options and the orchestrator, and `qrFile` paths are written under `buildDir` with pandoc run from `buildDir` so the image paths resolve.
- **No placeholders:** every code/command step is concrete.
```
