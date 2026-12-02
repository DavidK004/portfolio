// Fails when a secret appears in client assets or prerendered output (CONTACT-17).
// Server route JS legitimately reads secrets from process.env, so only static/** and server/app/** non-JS files are scanned.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DUMMY_TELEGRAM_BOT_TOKEN, DUMMY_TELEGRAM_CHAT_ID } from "../tests/mock-server/config.ts";

const excludedServerSuffixes = [".js", ".js.map", ".nft.json"];

function collectFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(entryPath));
    else found.push(entryPath);
  }
  return found;
}

export function findSecretLeaks(nextDirectory: string, secrets: string[]): string[] {
  const staticFiles = collectFiles(path.join(nextDirectory, "static"));
  const serverFiles = collectFiles(path.join(nextDirectory, "server", "app")).filter(
    (filePath) => !excludedServerSuffixes.some((suffix) => filePath.endsWith(suffix)),
  );
  return [...staticFiles, ...serverFiles]
    .filter((filePath) => {
      const text = readFileSync(filePath, "utf8");
      return secrets.some((secret) => text.includes(secret));
    })
    .map((filePath) => path.relative(nextDirectory, filePath).split(path.sep).join("/"))
    .sort();
}

if (import.meta.main) {
  const nextDirectory = path.join(process.cwd(), ".next");
  if (!existsSync(path.join(nextDirectory, "static"))) {
    console.error("No build output found in .next/static");
    process.exit(1);
  }
  const leaks = findSecretLeaks(nextDirectory, [DUMMY_TELEGRAM_BOT_TOKEN, DUMMY_TELEGRAM_CHAT_ID]);
  if (leaks.length > 0) {
    console.error("Secrets found in client or prerendered files:");
    for (const leak of leaks) console.error(`  ${leak}`);
    process.exit(1);
  }
  console.log("Secret leak check passed.");
}
