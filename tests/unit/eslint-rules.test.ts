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

describe("ESLint content import boundary", { timeout: 30_000 }, () => {
  const restrictedImportCode = (specifier: string) =>
    `import { uiStrings } from "${specifier}";\nexport const strings = uiStrings;\n`;

  test("CONTENT-12: a page can't import content directly", async () => {
    expect(await ruleIds(restrictedImportCode("../../content/ui-strings"), "src/app/page.tsx")).toContain(
      "no-restricted-imports",
    );
  });

  test("CONTENT-12: a page can't import content via a bare content/ specifier", async () => {
    expect(await ruleIds(restrictedImportCode("content/ui-strings"), "src/app/page.tsx")).toContain(
      "no-restricted-imports",
    );
  });

  test("CONTENT-12: a component can't import content via a deeper relative path", async () => {
    expect(
      await ruleIds(restrictedImportCode("../../../content/ui-strings"), "src/components/layout/sidebar.tsx"),
    ).toContain("no-restricted-imports");
  });

  test("CONTENT-12: the data layer may import content", async () => {
    expect(await ruleIds(restrictedImportCode("../../../content/ui-strings"), "src/lib/content/load.ts")).not.toContain(
      "no-restricted-imports",
    );
  });

  test("CONTENT-12: @/lib/content is allowed everywhere", async () => {
    expect(
      await ruleIds(
        'import { getProfile } from "@/lib/content";\nexport const profile = getProfile;\n',
        "src/app/page.tsx",
      ),
    ).not.toContain("no-restricted-imports");
  });

  test("CONTENT-12: a page can't deep-import the data layer", async () => {
    expect(
      await ruleIds(
        'import { simpleIconExists } from "@/lib/content/simple-icons";\nexport const exists = simpleIconExists;\n',
        "src/app/page.tsx",
      ),
    ).toContain("no-restricted-imports");
  });

  test("CONTENT-12: shared is allowed everywhere", async () => {
    expect(
      await ruleIds(
        'import { formatDate } from "@/lib/content/shared";\nexport const format = formatDate;\n',
        "src/components/x.tsx",
      ),
    ).not.toContain("no-restricted-imports");
  });
});
