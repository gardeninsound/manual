import matter from 'gray-matter';

/** Build the live URL for an interactive island from its name. */
export function interactiveUrl(name, site, base) {
  const cleanSite = site.replace(/\/+$/, '');
  const cleanBase = base.replace(/^\/+|\/+$/g, '');
  const path = cleanBase ? `/${cleanBase}/` : '/';
  return `${cleanSite}${path}lab/${name}`;
}

/** Fallback caption: "poster-pole" -> "Poster pole". */
export function humanizeCaption(name) {
  const words = name.split(/[-_]+/).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Parse a raw markdown/MDX string into { data, body }. */
export function parseFrontmatter(raw) {
  const { data, content } = matter(raw);
  return { data, body: content };
}

/** Keep printable pages (printable !== false), sorted by ascending order. */
export function selectPrintable(pages) {
  const printable = pages.filter(
    (p) => p.data.printable !== false && p.data.status !== 'draft',
  );
  for (const p of printable) {
    if (typeof p.data.order !== 'number') {
      throw new Error(`Printable page "${p.slug}" is missing a numeric "order" field.`);
    }
  }
  return printable.sort((a, b) => a.data.order - b.data.order);
}

/** Remove ESM `import ... ;` lines (MDX leftovers), single-line and multi-line block forms. */
export function stripImports(body) {
  return body
    .replace(/^\s*import\s+(?:type\s+)?\{[^}]*\}\s*from\s*['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*import\s.+?;?\s*$/gm, '');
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

/**
 * Replace each <Interactive name="X" /> with a blockquote caption block
 * (caption + live URL + QR image) and return the list of islands used.
 * Pure: does not generate the QR files, only references their paths.
 */
export function transformInteractives(body, { captions, site, base, qrDir }) {
  const used = [];
  const re = /<Interactive\b[^>]*?\sname=["']([^"']+)["'][^>]*\/>/g;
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

/** Render a page to markdown: title as H1 heading, then the cleaned body. */
export function renderPage({ data, body }) {
  return `# ${data.title}\n\n${body.trim()}\n`;
}
