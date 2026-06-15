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
const fontsDir = join(here, 'fonts'); // bundled TTFs Typst loads via --font-path
const qrDir = 'qr'; // relative path used inside the markdown / pandoc cwd

const DEFAULTS = {
  title: 'Manual',
  page: { width: '5.5in', height: '8.5in' },
  margin: { top: '0.4in', bottom: '0.5in', left: '0.7in', right: '0.7in' },
  fonts: { body: 'Spectral', heading: 'Archivo', mono: 'Space Mono' },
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

  const raw = loadJson(join(here, 'zine.config.json'), {});
  const config = {
    ...DEFAULTS,
    ...raw,
    page: { ...DEFAULTS.page, ...(raw.page ?? {}) },
    margin: { ...DEFAULTS.margin, ...(raw.margin ?? {}) },
    fonts: { ...DEFAULTS.fonts, ...(raw.fonts ?? {}) },
  };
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
    '--pdf-engine-opt=--font-path',
    `--pdf-engine-opt=${fontsDir}`,
    '--pdf-engine-opt=--ignore-system-fonts',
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
