import { describe, it, expect } from 'vitest';
import { MURAL_PAINTS, CONCRETE, DEFAULT_PAINT_INDEX, PAINT_ALPHA } from './paints';

describe('muralWall paints', () => {
  it('re-exports the palette and concrete', () => {
    expect(MURAL_PAINTS.length).toBeGreaterThan(0);
    expect(typeof CONCRETE).toBe('string');
  });

  it('default paint index is within the palette', () => {
    expect(DEFAULT_PAINT_INDEX).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_PAINT_INDEX).toBeLessThan(MURAL_PAINTS.length);
  });

  it('paint alpha is translucent (0 < a < 1)', () => {
    expect(PAINT_ALPHA).toBeGreaterThan(0);
    expect(PAINT_ALPHA).toBeLessThan(1);
  });
});
