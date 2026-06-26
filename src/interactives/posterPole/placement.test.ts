import { describe, it, expect } from 'vitest';
import { placePoster, SHAFT_TOP_PCT, SHAFT_BOTTOM_PCT } from './placement';

describe('placePoster', () => {
  it('clamps angle to within ±8 degrees', () => {
    expect(placePoster({ clickYFraction: 0.5, rng: () => 1 }).angleDeg).toBeCloseTo(8);
    expect(placePoster({ clickYFraction: 0.5, rng: () => 0 }).angleDeg).toBeCloseTo(-8);
  });

  it('centers x and zeroes angle when rng is 0.5', () => {
    const p = placePoster({ clickYFraction: 0.5, rng: () => 0.5 });
    expect(p.xPct).toBeCloseTo(50);
    expect(p.angleDeg).toBeCloseTo(0);
  });

  it('clamps yPct to the shaft bounds (below the bend, above the base)', () => {
    expect(placePoster({ clickYFraction: 2, rng: () => 0.5 }).yPct).toBe(SHAFT_BOTTOM_PCT);
    expect(placePoster({ clickYFraction: -1, rng: () => 0.5 }).yPct).toBe(SHAFT_TOP_PCT);
  });

  it('keeps xPct within 10..90', () => {
    const lo = placePoster({ clickYFraction: 0.5, rng: () => 0 }).xPct;
    const hi = placePoster({ clickYFraction: 0.5, rng: () => 1 }).xPct;
    expect(lo).toBeGreaterThanOrEqual(10);
    expect(hi).toBeLessThanOrEqual(90);
  });
});
