// Posters only land on the straight shaft: below the cobra arm/lamp head and
// above the base. Keeps signs off the bend of the streetlight.
export const SHAFT_TOP_PCT = 30;
export const SHAFT_BOTTOM_PCT = 90;

export interface Placement {
  xPct: number; // horizontal position within the pole stage (10..90)
  yPct: number; // vertical position on the shaft (SHAFT_TOP_PCT..SHAFT_BOTTOM_PCT)
  angleDeg: number; // poster rotation (-8..8)
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Compute a clamped position + jaunty angle for a poster from a tap point.
 * `rng` is injected (Math.random at runtime) so tests are deterministic.
 */
export function placePoster(input: { clickYFraction: number; rng: () => number }): Placement {
  const { clickYFraction, rng } = input;
  const yPct = clamp(clickYFraction * 100, SHAFT_TOP_PCT, SHAFT_BOTTOM_PCT);
  const xJitter = (rng() * 2 - 1) * 12; // ±12% around center
  const xPct = clamp(50 + xJitter, 10, 90);
  const angleDeg = (rng() * 2 - 1) * 8; // ±8°
  return { xPct, yPct, angleDeg };
}
