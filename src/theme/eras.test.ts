import { describe, it, expect } from 'vitest';
import { eraVars, eraLabel, ERAS, type Era } from './eras';

describe('eras', () => {
  it('exposes the four eras', () => {
    expect(ERAS).toEqual(['poster', 'land-use', 'mural', 'church']);
  });

  it('eraVars overrides only ground/ink/accent/accent-2', () => {
    expect(Object.keys(eraVars('mural')).sort()).toEqual(
      ['--accent', '--accent-2', '--ground', '--ink'].sort(),
    );
  });

  it('each era yields a distinct accent', () => {
    const accents = ERAS.map((e: Era) => eraVars(e)['--accent']);
    expect(new Set(accents).size).toBe(ERAS.length);
  });

  it('returns an empty override when era is undefined', () => {
    expect(eraVars(undefined)).toEqual({});
  });

  it('every era has a human label', () => {
    for (const e of ERAS) expect(eraLabel(e)).toMatch(/\S/);
    expect(eraLabel('mural')).toBe('Gas-station mural');
  });
});
