export interface InteractiveMeta {
  key: string;
  label: string;
  description: string;
}

/** Metadata for every embeddable interactive. `key` is the <Interactive name>. */
export const INTERACTIVES: InteractiveMeta[] = [
  {
    key: 'poster-pole',
    label: 'Poster Pole',
    description: 'Type a message and slap it on the pole.',
  },
];
