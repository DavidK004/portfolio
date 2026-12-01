import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { findSecretLeaks } from "./check-secret-leak.ts";

const temporaryDirectories: string[] = [];

function writeFixture(root: string, relativePath: string, contents: string) {
  const filePath = path.join(root, relativePath);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, contents);
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

describe("secret leak check", () => {
  it("CONTACT-17: finds a secret in static and prerendered files only", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "secret-leak-"));
    temporaryDirectories.push(root);
    writeFixture(root, "static/chunks/a.js", "const token = 'tok-123';");
    writeFixture(root, "server/app/contact.html", "<p>chat-456</p>");
    writeFixture(root, "server/app/page.js", "const token = 'tok-123';");
    writeFixture(root, "static/b.css", "body{color:red}");

    expect(findSecretLeaks(root, ["tok-123", "chat-456"])).toEqual(["server/app/contact.html", "static/chunks/a.js"]);
  });
});
