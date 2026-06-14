export type ThemeName = 'agitprop' | 'defaced';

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
}

const DISPLAY = "'Archivo Black', system-ui, sans-serif";
const BODY = "'Spectral', Georgia, serif";
const MONO = "'Space Mono', ui-monospace, monospace";

export const themes: Record<ThemeName, ThemeTokens> = {
  // v1 default: high-contrast agitprop ("official document being defaced")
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
  },
};

export const DEFAULT_THEME: ThemeName = 'agitprop';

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
  };
}
