import { describe, it, expect } from 'vitest';
import { MURAL_PAINTS, CONCRETE } from './muralPaints';

const HEX = /^#[0-9a-f]{6}$/i;

describe('mural paints', () => {
  it('has exactly 6 paints', () => {
    expect(MURAL_PAINTS).toHaveLength(6);
  });

  it('each paint has a name and a valid hex color', () => {
    for (const p of MURAL_PAINTS) {
      expect(p.name.trim().length).toBeGreaterThan(0);
      expect(p.color).toMatch(HEX);
    }
  });

  it('paint names are unique', () => {
    const names = MURAL_PAINTS.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('concrete is a valid hex color', () => {
    expect(CONCRETE).toMatch(HEX);
  });
});
