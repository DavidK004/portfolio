import { ESLint } from "eslint";
import { describe, expect, test } from "vitest";

const eslint = new ESLint({ cwd: process.cwd() });

async function ruleIds(code: string, filePath = "src/fixture.ts"): Promise<Array<string | null>> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((message) => message.ruleId);
}

describe("ESLint naming and accessibility rules", { timeout: 30_000 }, () => {
  test("FOUND-01: single-letter identifiers are rejected", async () => {
    expect(await ruleIds("export const l = 1;")).toContain("id-length");
  });

  test("FOUND-01: x, y and _ are allowed", async () => {
    expect(await ruleIds("export const x = 1; export const y = 2; export const _ = 3;")).not.toContain("id-length");
  });

  test.each(["res", "req", "err", "btn", "idx", "el", "cb", "ctx"])("FOUND-01: %s is denylisted", async (name) => {
    expect(await ruleIds(`export const ${name} = 1;`)).toContain("id-denylist");
  });

  test("FOUND-01: naming rules also cover CommonJS config files", async () => {
    expect(await ruleIds("const l = 1;\nmodule.exports = l;\n", "lighthouse/fixture.cjs")).toContain("id-length");
  });

  test("FOUND-01: jsx-a11y strict rules are active", async () => {
    expect(await ruleIds('export const Image = () => <img src="/a.png" />;', "src/fixture.tsx")).toContain(
      "jsx-a11y/alt-text",
    );
  });
});
