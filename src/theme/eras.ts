export type Era = 'poster' | 'land-use' | 'mural' | 'church';

export const ERAS: Era[] = ['poster', 'land-use', 'mural', 'church'];

interface EraPalette {
  ground: string;
  ink: string;
  accent: string;
  accent2: string;
}

const palettes: Record<Era, EraPalette> = {
  poster: { ground: '#f4efe6', ink: '#111111', accent: '#e4002b', accent2: '#0a3bd6' },
  'land-use': { ground: '#eae3d0', ink: '#16140f', accent: '#ff7a00', accent2: '#0a3bd6' },
  mural: { ground: '#f1ece6', ink: '#141414', accent: '#0aa06e', accent2: '#ff2d8b' },
  church: { ground: '#ece7ef', ink: '#1b1622', accent: '#6b3fa0', accent2: '#e4b200' },
};

/** Per-era palette override (subset of theme vars), scoped to a section wrapper. */
export function eraVars(era?: Era): Record<string, string> {
  if (!era) return {};
  const p = palettes[era];
  return {
    '--ground': p.ground,
    '--ink': p.ink,
    '--accent': p.accent,
    '--accent-2': p.accent2,
  };
}

const labels: Record<Era, string> = {
  poster: 'Poster era',
  'land-use': 'Land-use signs',
  mural: 'Gas-station mural',
  church: 'Admiral Church',
};

/** Human-readable name for an era, e.g. for the era badge on a page. */
export function eraLabel(era: Era): string {
  return labels[era];
}
