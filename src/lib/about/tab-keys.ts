/**
 * The tab a key press moves to in a horizontal WAI-ARIA tablist (ABOUT-06): arrows wrap around, Home and End jump.
 * Returns `null` for any other key, so the caller leaves the event alone.
 */
export function tabIndexForKey(key: string, current: number, count: number): number | null {
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
