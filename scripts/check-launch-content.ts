// Fails launch builds (ALLOW_INDEXING=true) whose prerendered output still contains placeholder text (CONTENT-16).
// Compiled route JS is not scanned: it legitimately contains the `https://portfolio.example` fallback default.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { findLaunchBlockers } from "./launch-blockers.ts";

if (process.env.ALLOW_INDEXING !== "true") {
  console.log('Launch content check skipped (ALLOW_INDEXING is not "true").');
  process.exit(0);
}

const root = process.cwd();
const outputDirectory = path.join(root, ".next", "server", "app");
const scannedExtensions = [".html", ".rsc", ".body"];

function collectFiles(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      found.push(...collectFiles(entryPath));
    } else if (scannedExtensions.some((extension) => entry.name.endsWith(extension))) {
      found.push(entryPath);
    }
  }
  return found;
}

let filePaths: string[] = [];
try {
  filePaths = collectFiles(outputDirectory);
} catch {
  // A missing directory is reported below like an empty one.
}

if (filePaths.length === 0) {
  console.error("No build output found in .next/server/app");
  process.exit(1);
}

const blockers = findLaunchBlockers(
  filePaths.map((filePath) => ({ path: path.relative(root, filePath), text: readFileSync(filePath, "utf8") })),
);

if (blockers.length > 0) {
  for (const blocker of blockers) {
    console.error(`${blocker.path}: ${blocker.rule}: "${blocker.excerpt}"`);
  }
  process.exit(1);
}

console.log(`Launch content check passed (${filePaths.length} files scanned).`);
