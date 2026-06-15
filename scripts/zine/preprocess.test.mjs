import { describe, it, expect } from 'vitest';
import { interactiveUrl, humanizeCaption, parseFrontmatter, selectPrintable } from './preprocess.mjs';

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
