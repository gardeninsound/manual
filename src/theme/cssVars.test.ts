import { describe, it, expect } from 'vitest';
import { cssVars } from './cssVars';

describe('cssVars', () => {
  it('serializes a vars object to a style string', () => {
    expect(cssVars({ '--ink': '#111', '--ground': '#fff' })).toBe('--ink:#111;--ground:#fff');
  });

  it('returns an empty string for no vars', () => {
    expect(cssVars({})).toBe('');
  });
});
