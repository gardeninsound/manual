export const CAPTIONS: string[] = [
  'proof you exist',
  'old messages, new backdrop',
  'skin in the game',
  'it makes me feel like i live in a neighborhood',
];

/** Pick a caption from the post count: advances every 3 posts, wraps around. */
export function captionForCount(n: number): string {
  if (n <= 0) return CAPTIONS[0];
  const idx = Math.floor(n / 3) % CAPTIONS.length;
  return CAPTIONS[idx];
}
