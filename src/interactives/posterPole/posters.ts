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

/** Advance to the next suggestion index, wrapping around. Drives the phrase
 *  that changes after every poster goes up. */
export function nextPhraseIndex(current: number, length: number = SUGGESTIONS.length): number {
  if (length <= 0) return 0;
  return (current + 1) % length;
}

/** Visual styles a posted poster can take, for variety. */
export const TREATMENTS: Treatment[] = [
  { tone: 'accent', font: 'display' },
  { tone: 'accent-2', font: 'mono' },
  { tone: 'ink', font: 'display' },
  { tone: 'accent-2', font: 'display' },
  { tone: 'accent', font: 'mono' },
];
