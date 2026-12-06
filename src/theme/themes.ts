export type ThemeName = 'agitprop' | 'defaced' | 'neighborly';

export interface ThemeTokens {
  ground: string;
  ink: string;
  ink2: string;
  accent: string;
  accent2: string;
  stamp: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  paperTexture: '0' | '1';
  blend: 'normal' | 'multiply';
  radius: string;
  stampOpacity: string;
  highlight: string;
  shadow: string;
}

const DISPLAY = "'Archivo Black', system-ui, sans-serif";
const BODY = "'Spectral', Georgia, serif";
const MONO = "'Space Mono', ui-monospace, monospace";
// Neighborly faces: friendly display + an easy-reading body with plain zeros.
const FRIENDLY_DISPLAY = "'Bricolage Grotesque Variable', system-ui, sans-serif";
const FRIENDLY_BODY = "'Figtree Variable', system-ui, sans-serif";

export const themes: Record<ThemeName, ThemeTokens> = {
  // v1 look (kept for /lab/design-system/): high-contrast agitprop ("official document being defaced")
  agitprop: {
    ground: '#f4efe6',
    ink: '#111111',
    ink2: '#5b5b5b',
    accent: '#e4002b',
    accent2: '#0a3bd6',
    stamp: '#c0392b',
    fontDisplay: DISPLAY,
    fontBody: BODY,
    fontMono: MONO,
    paperTexture: '0',
    blend: 'multiply',
    radius: '0px',
    stampOpacity: '0.85',
    highlight: 'transparent',
    shadow: 'none',
  },
  // Alternate preset proving swappability: manila "defaced document".
  defaced: {
    ground: '#e7dcc4',
    ink: '#1a1a1a',
    ink2: '#6b5b3e',
    accent: '#0a3bd6',
    accent2: '#ff2d8b',
    stamp: '#c0392b',
    fontDisplay: DISPLAY,
    fontBody: BODY,
    fontMono: MONO,
    paperTexture: '1',
    blend: 'multiply',
    radius: '0px',
    stampOpacity: '0.85',
    highlight: 'transparent',
    shadow: 'none',
  },
  // Default: simpler, easier to read, more playful. Posters and stickers, not forms.
  neighborly: {
    ground: '#fbf7ef',
    ink: '#1f1c18',
    ink2: '#6b645a',
    accent: '#ff5a36',
    accent2: '#2756c5',
    stamp: '#ff5a36',
    fontDisplay: FRIENDLY_DISPLAY,
    fontBody: FRIENDLY_BODY,
    fontMono: MONO,
    paperTexture: '0',
    blend: 'normal',
    radius: '14px',
    stampOpacity: '1',
    highlight: '#ffd84d',
    shadow: '3px 4px 0 #1f1c18',
  },
};

export const DEFAULT_THEME: ThemeName = 'neighborly';

/** Map a theme's tokens to CSS custom properties. */
export function themeVars(name: ThemeName): Record<string, string> {
  const t = themes[name];
  return {
    '--ground': t.ground,
    '--ink': t.ink,
    '--ink-2': t.ink2,
    '--accent': t.accent,
    '--accent-2': t.accent2,
    '--stamp': t.stamp,
    '--font-display': t.fontDisplay,
    '--font-body': t.fontBody,
    '--font-mono': t.fontMono,
    '--paper-texture': t.paperTexture,
    '--blend': t.blend,
    '--radius': t.radius,
    '--stamp-opacity': t.stampOpacity,
    '--highlight': t.highlight,
    '--shadow': t.shadow,
  };
}
