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
  {
    key: 'mural-wall',
    label: 'Mural Wall',
    description: 'Roll bright pastel paint onto a concrete wall — layer over what\'s there.',
  },
  {
    key: 'hand-puppet',
    label: 'Hand Puppet',
    description: 'Move to make it look around; press and hold to make it talk.',
  },
];
