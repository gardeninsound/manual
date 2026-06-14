export interface Treatment {
  tone: 'accent' | 'accent-2' | 'ink';
  font: 'display' | 'mono';
}

/** Starting/example phrases: seed the input and power the suggestion chips. */
export const SUGGESTIONS: string[] = [
  'glad you are here',
  'look!',
  'around town',
  'proof you exist',
  'who lives here?',
  'make a duck',
];

/** Visual styles a posted poster can take, for variety. */
export const TREATMENTS: Treatment[] = [
  { tone: 'accent', font: 'display' },
  { tone: 'accent-2', font: 'mono' },
  { tone: 'ink', font: 'display' },
  { tone: 'accent-2', font: 'display' },
  { tone: 'accent', font: 'mono' },
];
