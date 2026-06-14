export interface NavEntry {
  slug: string;
  title: string;
  chapter: string;
  order: number;
}

/** Return a new array of entries sorted by ascending `order`. */
export function buildToc(entries: NavEntry[]): NavEntry[] {
  return [...entries].sort((a, b) => a.order - b.order);
}

/** Given an ordered TOC and a slug, return the previous/next entries. */
export function adjacent(
  toc: NavEntry[],
  slug: string,
): { prev?: NavEntry; next?: NavEntry } {
  const i = toc.findIndex((e) => e.slug === slug);
  if (i === -1) return {};
  return { prev: toc[i - 1], next: toc[i + 1] };
}
