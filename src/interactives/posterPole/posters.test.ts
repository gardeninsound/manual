import { describe, it, expect } from 'vitest';
import { SUGGESTIONS, TREATMENTS, nextPhraseIndex, type Treatment } from './posters';

const MESSAGE_LIMIT = 28; // mirrors message.ts (Task 2); inlined to keep Task 1 self-contained
const TONES = ['accent', 'accent-2', 'ink'];
const FONTS = ['display', 'mono'];

describe('posters data', () => {
  it('has non-empty suggestions, each within the message limit', () => {
    expect(SUGGESTIONS.length).toBeGreaterThan(0);
    for (const s of SUGGESTIONS) {
      expect(s.trim().length).toBeGreaterThan(0);
      expect(s.length).toBeLessThanOrEqual(MESSAGE_LIMIT);
    }
  });

  it('includes the requested starting phrases', () => {
    expect(SUGGESTIONS).toEqual(
      expect.arrayContaining(['glad you are here', 'look!', 'around town']),
    );
  });

  it('cycles to the next phrase index and wraps around', () => {
    expect(nextPhraseIndex(0, SUGGESTIONS.length)).toBe(1);
    expect(nextPhraseIndex(SUGGESTIONS.length - 1, SUGGESTIONS.length)).toBe(0);
  });

  it('guards against a zero-length list', () => {
    expect(nextPhraseIndex(3, 0)).toBe(0);
  });

  it('has at least one treatment, all with valid tone + font', () => {
    expect(TREATMENTS.length).toBeGreaterThan(0);
    for (const t of TREATMENTS as Treatment[]) {
      expect(TONES).toContain(t.tone);
      expect(FONTS).toContain(t.font);
    }
  });
});
