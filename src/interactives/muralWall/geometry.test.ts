import { describe, it, expect } from 'vitest';
import { strokeAngle, interpolatePoints, rollerBarCorners } from './geometry';

describe('strokeAngle', () => {
  it('is 0 for rightward motion', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 5, y: 0 })).toBeCloseTo(0);
  });

  it('is PI/2 for downward motion', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 0, y: 5 })).toBeCloseTo(Math.PI / 2);
  });

  it('is PI/4 for a down-right diagonal', () => {
    expect(strokeAngle({ x: 0, y: 0 }, { x: 3, y: 3 })).toBeCloseTo(Math.PI / 4);
  });

  it('falls back to 0 for a zero-length move', () => {
    expect(strokeAngle({ x: 2, y: 2 }, { x: 2, y: 2 })).toBe(0);
  });
});

describe('interpolatePoints', () => {
  it('spaces points along the segment and includes the endpoint', () => {
    const pts = interpolatePoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 5);
    expect(pts).toEqual([
      { x: 5, y: 0 },
      { x: 10, y: 0 },
    ]);
  });

  it('returns just the endpoint when the move is shorter than spacing', () => {
    expect(interpolatePoints({ x: 0, y: 0 }, { x: 2, y: 0 }, 5)).toEqual([{ x: 2, y: 0 }]);
  });

  it('guards spacing <= 0 by returning the endpoint', () => {
    expect(interpolatePoints({ x: 0, y: 0 }, { x: 9, y: 9 }, 0)).toEqual([{ x: 9, y: 9 }]);
  });
});

describe('rollerBarCorners', () => {
  it('lays the bar perpendicular to a horizontal drag (angle 0)', () => {
    // width spans the perpendicular (y) axis, length spans along (x) axis
    const c = rollerBarCorners({ x: 0, y: 0 }, 0, 10, 2);
    const xs = c.map((p) => p.x);
    const ys = c.map((p) => p.y);
    expect(Math.max(...xs)).toBeCloseTo(1); // length/2
    expect(Math.min(...xs)).toBeCloseTo(-1);
    expect(Math.max(...ys)).toBeCloseTo(5); // width/2
    expect(Math.min(...ys)).toBeCloseTo(-5);
  });

  it('returns 4 corners centered on the given point', () => {
    const c = rollerBarCorners({ x: 4, y: 7 }, Math.PI / 4, 8, 4);
    expect(c).toHaveLength(4);
    const cx = c.reduce((s, p) => s + p.x, 0) / 4;
    const cy = c.reduce((s, p) => s + p.y, 0) / 4;
    expect(cx).toBeCloseTo(4);
    expect(cy).toBeCloseTo(7);
  });
});
