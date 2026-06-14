import { describe, it, expect } from 'vitest';
import { buildToc, adjacent, type NavEntry } from './nav';

const entries: NavEntry[] = [
  { slug: '04-dealing-with-bills', title: "Don't Be a Bill", chapter: 'Power & Control', order: 4 },
  { slug: '01-mandate', title: 'Why We Make Propaganda', chapter: 'Introduction', order: 1 },
  { slug: '02-poster-era', title: 'The Poster Era', chapter: 'History', order: 2 },
];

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
