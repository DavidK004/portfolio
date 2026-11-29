/**
 * Focus trap for the drawer (SHELL-09): the item Tab must move focus to so it stays inside `items`,
 * or `null` when the browser's own focus move already stays inside.
 */
export function wrapFocusTarget<Item>(items: readonly Item[], active: unknown, backwards: boolean): Item | null {
  if (items.length === 0) return null;
  const first = items[0];
  const last = items[items.length - 1];
  const position = items.indexOf(active as Item);
  if (position === -1) return backwards ? last : first;
  if (backwards && position === 0) return last;
  if (!backwards && position === items.length - 1) return first;
  return null;
}
