import matter from 'gray-matter';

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
