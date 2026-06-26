export interface Point {
  x: number;
  y: number;
}

/** Angle (radians) of the movement vector a→b. Zero-length move falls back to 0. */
export function strokeAngle(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return 0;
  return Math.atan2(dy, dx);
}

/**
 * Evenly spaced points from just past `a` through `b` (endpoint always
 * included) so a fast drag renders as a continuous swath. `spacing <= 0`
 * returns just the endpoint.
 */
export function interpolatePoints(a: Point, b: Point, spacing: number): Point[] {
  if (spacing <= 0) return [b];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.floor(dist / spacing));
  const pts: Point[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: a.x + dx * t, y: a.y + dy * t });
  }
  return pts;
}

/**
 * Four corners (draw order) of the roller bar centered at `center`: it spans
 * `width` perpendicular to `angle` (the broad roller dimension) and `length`
 * along `angle` (the thin footprint in the travel direction).
 */
export function rollerBarCorners(
  center: Point,
  angle: number,
  width: number,
  length: number,
): Point[] {
  const ax = Math.cos(angle); // unit vector along the drag
  const ay = Math.sin(angle);
  const px = -Math.sin(angle); // unit vector perpendicular to the drag
  const py = Math.cos(angle);
  const hl = length / 2;
  const hw = width / 2;
  return [
    { x: center.x - ax * hl - px * hw, y: center.y - ay * hl - py * hw },
    { x: center.x + ax * hl - px * hw, y: center.y + ay * hl - py * hw },
    { x: center.x + ax * hl + px * hw, y: center.y + ay * hl + py * hw },
    { x: center.x - ax * hl + px * hw, y: center.y - ay * hl + py * hw },
  ];
}
