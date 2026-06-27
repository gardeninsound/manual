export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export const MAX_HEAD_DEG = 12; // head tilt toward the cursor
export const MAX_PUPIL = 6;     // pupil travel in SVG units
export const MAX_BROW = 4;      // brow lift when looking up

const YAP_SPEED = 0.018; // rad per ms — flutter rate while talking

export interface Gaze {
  headDeg: number;
  pupilX: number;
  pupilY: number;
  browLift: number;
}

/**
 * Map a cursor position (relative to stage center, each axis ~[-1,1]) to the
 * puppet's gaze. Inputs are clamped so out-of-bounds pointers are safe.
 */
export function gazeTarget(fx: number, fy: number): Gaze {
  const cx = clamp(fx, -1, 1);
  const cy = clamp(fy, -1, 1);
  return {
    headDeg: cx * MAX_HEAD_DEG,
    pupilX: cx * MAX_PUPIL,
    pupilY: cy * MAX_PUPIL,
    browLift: Math.max(0, -cy) * MAX_BROW, // brows lift only when looking up
  };
}

/**
 * Jaw openness 0..1. Closed (0) when not pressed; a lively "yap" flutter in
 * [0.55, 1] while pressed. Deterministic in elapsedMs, so it is unit-testable.
 */
export function jawOpenness(pressed: boolean, elapsedMs: number): number {
  if (!pressed) return 0;
  return 0.55 + 0.45 * Math.abs(Math.sin(elapsedMs * YAP_SPEED));
}
