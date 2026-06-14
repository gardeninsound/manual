export const MESSAGE_LIMIT = 28;

/** Truncate the raw input to the character limit (preserve the user's words). */
export function clampMessage(raw: string, limit: number = MESSAGE_LIMIT): string {
  return raw.slice(0, limit);
}

/** A message is postable when it has at least one non-whitespace character. */
export function isPostable(text: string): boolean {
  return text.trim().length > 0;
}
