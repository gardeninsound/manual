import { describe, it, expect } from 'vitest';
import { themes, themeVars, DEFAULT_THEME, type ThemeName } from './themes';

const ALL: ThemeName[] = ['agitprop', 'defaced'];

describe('themes', () => {
  it('default theme is agitprop', () => {
    expect(DEFAULT_THEME).toBe('agitprop');
  });

  it('themeVars emits the agitprop accent', () => {
    expect(themeVars('agitprop')['--accent']).toBe('#e4002b');
  });

  it('every theme defines the same set of variable keys', () => {
    const keysFor = (n: ThemeName) => Object.keys(themeVars(n)).sort();
    const base = keysFor('agitprop');
    for (const name of ALL) {
      expect(keysFor(name)).toEqual(base);
    }
  });

  it('every theme is present in the themes record', () => {
    for (const name of ALL) {
      expect(themes[name]).toBeDefined();
    }
  });
});
