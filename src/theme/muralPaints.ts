export interface Paint {
  name: string;
  color: string;
}

/** Bright pastel paints for the mural-wall interactive. The single source of
 *  truth for paint colors, kept in the theme layer (no color in components). */
export const MURAL_PAINTS: Paint[] = [
  { name: 'mint', color: '#9fe6c4' },
  { name: 'sky', color: '#9ecbf2' },
  { name: 'coral', color: '#f5a8a1' },
  { name: 'lemon', color: '#f3e59c' },
  { name: 'lilac', color: '#c7b4ee' },
  { name: 'peach', color: '#f6c79c' },
];

/** Bare concrete-wall base color. */
export const CONCRETE = '#bdb8b0';
