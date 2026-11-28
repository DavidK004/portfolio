// Pure placeholder detection for the launch-content check (CONTENT-16). No file system access here.
export type LaunchBlocker = {
  path: string;
  rule: "lorem-ipsum" | "placeholder-domain";
  excerpt: string;
};

const EXCERPT_LENGTH = 40;

const rules: Array<{ rule: LaunchBlocker["rule"]; pattern: RegExp }> = [
  { rule: "lorem-ipsum", pattern: /lorem\s+ipsum/gi },
  { rule: "placeholder-domain", pattern: /portfolio\.example/g },
];

// The match plus an equal share of surrounding text, at most 40 characters in total.
// Whitespace (including newlines) becomes a single space each, so lengths are preserved.
function excerptAround(text: string, index: number, matchLength: number): string {
  const padding = Math.max(0, Math.floor((EXCERPT_LENGTH - matchLength) / 2));
  const start = Math.max(0, index - padding);
  const end = Math.min(text.length, index + matchLength + padding);
  return text.slice(start, end).replace(/\s/g, " ").slice(0, EXCERPT_LENGTH);
}

export function findLaunchBlockers(files: Array<{ path: string; text: string }>): LaunchBlocker[] {
  const blockers: LaunchBlocker[] = [];
  for (const file of files) {
    for (const { rule, pattern } of rules) {
      for (const match of file.text.matchAll(pattern)) {
        blockers.push({ path: file.path, rule, excerpt: excerptAround(file.text, match.index, match[0].length) });
      }
    }
  }
  return blockers;
}
