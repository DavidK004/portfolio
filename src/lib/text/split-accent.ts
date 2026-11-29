/** Splits `text` around the first occurrence of `accent`. Throws if the accent is not in the text. */
export function splitAccent(text: string, accent: string): { before: string; accent: string; after: string } {
  const start = text.indexOf(accent);
  if (start === -1) {
    throw new Error(`Accent "${accent}" not found in "${text}"`);
  }
  return { before: text.slice(0, start), accent, after: text.slice(start + accent.length) };
}
