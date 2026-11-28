import { describe, expect, it } from "vitest";
import { slugFromFileName } from "./projects";
import { ContentValidationError } from "./validate";

describe("slugFromFileName", () => {
  it("strips the .mdx extension", () => {
    expect(slugFromFileName("portfolio.mdx")).toBe("portfolio");
    expect(slugFromFileName("esp32-weather-station.mdx")).toBe("esp32-weather-station");
  });

  it.each(["My Project.mdx", "Portfolio.mdx", "under_score.mdx"])(
    "Review Focus: invalid file name %s fails naming the file",
    (fileName) => {
      expect(() => slugFromFileName(fileName)).toThrow(ContentValidationError);
      expect(() => slugFromFileName(fileName)).toThrow(fileName);
    },
  );
});

describe("MDX pipeline", () => {
  it("compiles an .mdx file with frontmatter and a default component", async () => {
    const fixture = await import("../../../tests/fixtures/mdx-pipeline.mdx");
    expect((fixture.frontmatter as { title: string }).title).toBe("Fixture");
    expect(typeof fixture.default).toBe("function");
  });
});
