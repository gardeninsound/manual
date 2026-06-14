/** Serialize a map of CSS custom properties into an inline `style` string. */
export function cssVars(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `${key}:${value}`)
    .join(';');
}
