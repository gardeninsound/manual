import { describe, it, expect } from 'vitest';
import { INTERACTIVES } from './registry';

describe('interactives registry', () => {
  it('has at least the poster-pole entry', () => {
    expect(INTERACTIVES.some((i) => i.key === 'poster-pole')).toBe(true);
  });

  it('has unique keys and a label + description for each', () => {
    const keys = INTERACTIVES.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const i of INTERACTIVES) {
      expect(i.label.length).toBeGreaterThan(0);
      expect(i.description.length).toBeGreaterThan(0);
    }
  });
});
