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
