import { describe, expect, it } from "vitest";
import { slugFromFileName, slugsFromFileNames } from "./projects";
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

describe("slugsFromFileNames", () => {
  it("returns the slugs of valid file names", () => {
    expect(slugsFromFileNames(["a-b.mdx", "c.mdx"])).toEqual(["a-b", "c"]);
  });

  it("Review Focus: reports every invalid file name in one error", () => {
    const attempt = () => slugsFromFileNames(["good.mdx", "My Project.mdx", "under_score.mdx"]);
    expect(attempt).toThrow(ContentValidationError);
    try {
      attempt();
    } catch (error) {
      const { problems } = error as ContentValidationError;
      expect(problems).toHaveLength(2);
      expect(problems[0]).toContain("My Project.mdx");
      expect(problems[1]).toContain("under_score.mdx");
    }
  });
});

describe("MDX pipeline", () => {
  it("compiles an .mdx file with frontmatter and a default component", async () => {
    const fixture = await import("../../../tests/fixtures/mdx-pipeline.mdx");
    expect((fixture.frontmatter as { title: string }).title).toBe("Fixture");
    expect(typeof fixture.default).toBe("function");
  });
});
