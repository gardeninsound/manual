import { describe, it, expect } from 'vitest';
import { captionForCount, CAPTIONS } from './captions';

describe('captionForCount', () => {
  it('returns the first caption at 0 and for negatives', () => {
    expect(captionForCount(0)).toBe(CAPTIONS[0]);
    expect(captionForCount(-5)).toBe(CAPTIONS[0]);
  });

  it('advances every 3 posts', () => {
    expect(captionForCount(3)).toBe(CAPTIONS[1]);
    expect(captionForCount(6)).toBe(CAPTIONS[2]);
  });

  it('wraps around and never throws for large n', () => {
    const wrapped = captionForCount(3 * CAPTIONS.length);
    expect(wrapped).toBe(CAPTIONS[0]);
    expect(CAPTIONS).toContain(captionForCount(99999));
  });
});
