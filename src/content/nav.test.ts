import { describe, it, expect } from 'vitest';
import { buildToc, adjacent, groupBySection, type NavEntry } from './nav';

const entries: NavEntry[] = [
  { slug: '04-dealing-with-bills', title: 'How to Battle Bills', chapter: 'Power & Control', section: 'practice', order: 210, status: 'published' },
  { slug: '01-mandate', title: 'Why We Make Propaganda', chapter: 'Introduction', section: 'foundations', order: 10, status: 'published' },
  { slug: '02-poster-era', title: 'The Poster Era', chapter: 'History', section: 'story', order: 110, status: 'published' },
];

describe('groupBySection', () => {
  it('returns sections in canonical order, skipping empty ones', () => {
    expect(groupBySection(entries).map((g) => g.key)).toEqual([
      'foundations', 'story', 'practice',
    ]);
  });

  it('orders entries within a section by ascending order', () => {
    const extra = [...entries, { slug: 'x', title: 'X', chapter: 'P', section: 'practice', order: 220, status: 'published' } as NavEntry];
    const practice = groupBySection(extra).find((g) => g.key === 'practice')!;
    expect(practice.entries.map((e) => e.slug)).toEqual(['04-dealing-with-bills', 'x']);
  });

  it('does not mutate the input array', () => {
    const copy = [...entries];
    groupBySection(entries);
    expect(entries).toEqual(copy);
  });
});

describe('buildToc', () => {
  it('sorts entries by ascending order', () => {
    expect(buildToc(entries).map((e) => e.slug)).toEqual([
      '01-mandate',
      '02-poster-era',
      '04-dealing-with-bills',
    ]);
  });

  it('does not mutate the input array', () => {
    const copy = [...entries];
    buildToc(entries);
    expect(entries).toEqual(copy);
  });
});

describe('adjacent', () => {
  it('returns prev and next around a slug', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '02-poster-era')).toEqual({
      prev: toc[0],
      next: toc[2],
    });
  });

  it('returns undefined prev for the first entry', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '01-mandate').prev).toBeUndefined();
  });

  it('returns undefined next for the last entry', () => {
    const toc = buildToc(entries);
    expect(adjacent(toc, '04-dealing-with-bills').next).toBeUndefined();
  });
});
