import { describe, it, expect } from 'vitest';
import { interactiveUrl, humanizeCaption, parseFrontmatter, selectPrintable, stripImports, stripStrayJsx, transformInteractives, renderPage } from './preprocess.mjs';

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

  it('drops status:draft pages', () => {
    const withDraft = [
      { slug: 'a', data: { order: 1, status: 'published' }, body: '' },
      { slug: 'd', data: { order: 3, status: 'draft' }, body: '' },
    ];
    expect(selectPrintable(withDraft).map((p) => p.slug)).toEqual(['a']);
  });
});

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

describe('transformInteractives', () => {
  const opts = {
    captions: { 'poster-pole': 'The poster pole.' },
    site: 'https://vallandingham.me',
    base: '/bearisland-manual/',
    qrDir: 'qr',
  };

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

describe('renderPage', () => {
  it('prepends the title as an H1 and trims the body', () => {
    const md = renderPage({ data: { title: 'The Poster Era' }, body: '\n\nHello.\n\n' });
    expect(md).toBe('# The Poster Era\n\nHello.\n');
  });
});

// --- Robustness regressions (from code review) ---

describe('interactiveUrl edge cases', () => {
  it('does not double the slash when base is "/"', () => {
    expect(interactiveUrl('poster-pole', 'https://example.com', '/'))
      .toBe('https://example.com/lab/poster-pole');
  });

  it('handles an empty base', () => {
    expect(interactiveUrl('poster-pole', 'https://example.com', ''))
      .toBe('https://example.com/lab/poster-pole');
  });
});

describe('selectPrintable validation', () => {
  it('throws a clear error when a printable page lacks a numeric order', () => {
    expect(() => selectPrintable([{ slug: 'oops', data: {}, body: '' }]))
      .toThrow(/oops.*order/);
  });
});

describe('stripImports multi-line', () => {
  it('removes a multi-line block import but keeps prose', () => {
    const body = "import {\n  A,\n  B,\n} from './x';\n\nKeep me.\n";
    expect(stripImports(body).trim()).toBe('Keep me.');
  });
});

describe('transformInteractives attribute order', () => {
  it('matches when name= is not the first attribute', () => {
    const { body, used } = transformInteractives('<Interactive client:load name="poster-pole" />', {
      captions: { 'poster-pole': 'The poster pole.' },
      site: 'https://vallandingham.me',
      base: '/bearisland-manual/',
      qrDir: 'qr',
    });
    expect(body).not.toContain('<Interactive');
    expect(body).toContain('The poster pole.');
    expect(used[0].name).toBe('poster-pole');
  });
});
