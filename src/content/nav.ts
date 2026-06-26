export type Section = 'foundations' | 'story' | 'practice' | 'reference';

export const SECTIONS: { key: Section; label: string }[] = [
  { key: 'foundations', label: 'Foundations' },
  { key: 'story', label: 'The Story' },
  { key: 'practice', label: 'The Practice' },
  { key: 'reference', label: 'Lineage & Reference' },
];

export interface NavEntry {
  slug: string;
  title: string;
  chapter: string;
  section: Section;
  order: number;
  status: 'published' | 'draft';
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
