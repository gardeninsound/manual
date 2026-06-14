import { describe, it, expect } from 'vitest';
import { pickTreatment } from './treatment';
import { TREATMENTS } from './posters';

describe('pickTreatment', () => {
  it('returns the first treatment for rng 0', () => {
    expect(pickTreatment(() => 0)).toEqual(TREATMENTS[0]);
  });

  it('returns the last treatment for rng 1 (no out-of-bounds)', () => {
    expect(pickTreatment(() => 1)).toEqual(TREATMENTS[TREATMENTS.length - 1]);
  });

  it('always returns a member of TREATMENTS', () => {
    for (const r of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
      expect(TREATMENTS).toContainEqual(pickTreatment(() => r));
    }
  });
});
