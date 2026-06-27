import { describe, it, expect } from 'vitest';
import { clamp, gazeTarget, jawOpenness, MAX_HEAD_DEG, MAX_PUPIL, MAX_BROW } from './puppet';

describe('clamp', () => {
  it('clamps below, within, and above', () => {
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(clamp(0.3, -1, 1)).toBe(0.3);
    expect(clamp(5, -1, 1)).toBe(1);
  });
});

describe('gazeTarget', () => {
  it('is all zeros at center', () => {
    expect(gazeTarget(0, 0)).toEqual({ headDeg: 0, pupilX: 0, pupilY: 0, browLift: 0 });
  });

  it('looks right: positive head + pupilX, no brow lift', () => {
    const g = gazeTarget(1, 0);
    expect(g.headDeg).toBeCloseTo(MAX_HEAD_DEG);
    expect(g.pupilX).toBeCloseTo(MAX_PUPIL);
    expect(g.browLift).toBe(0);
  });

  it('looks up: negative pupilY and positive brow lift', () => {
    const g = gazeTarget(0, -1);
    expect(g.pupilY).toBeCloseTo(-MAX_PUPIL);
    expect(g.browLift).toBeCloseTo(MAX_BROW);
  });

  it('looks down: positive pupilY, no brow lift', () => {
    const g = gazeTarget(0, 1);
    expect(g.pupilY).toBeCloseTo(MAX_PUPIL);
    expect(g.browLift).toBe(0);
  });

  it('clamps out-of-range input to the [-1,1] result', () => {
    expect(gazeTarget(2, 2)).toEqual(gazeTarget(1, 1));
  });
});

describe('jawOpenness', () => {
  it('is 0 when not pressed', () => {
    expect(jawOpenness(false, 1234)).toBe(0);
  });

  it('stays within (0,1] while pressed', () => {
    for (const t of [0, 40, 90, 150, 300, 999]) {
      const v = jawOpenness(true, t);
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it('flutters (varies across time samples)', () => {
    const a = jawOpenness(true, 30);
    const b = jawOpenness(true, 120);
    expect(a).not.toBeCloseTo(b);
  });
});
