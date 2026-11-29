import { describe, expect, it } from "vitest";
import { findBodyHeadingProblems, slugFromFileName, slugsFromFileNames } from "./projects";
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

describe("findBodyHeadingProblems", () => {
  const SOURCE = "content/projects/example.mdx";

  it("DETAIL-05: ### and deeper headings are allowed", () => {
    expect(
      findBodyHeadingProblems(SOURCE, "export const frontmatter = {};\n\n### Goal\n\nText\n\n#### Detail\n"),
    ).toEqual([]);
  });

  it.each(["# Title", "## Section", "  ## Indented", "##"])(
    "DETAIL-05: a body heading %j fails, naming the file and line",
    (heading) => {
      const problems = findBodyHeadingProblems(SOURCE, `export const frontmatter = {};\n\n${heading}\n\nText\n`);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(`${SOURCE}: line 3`);
    },
  );

  it("DETAIL-05: # lines inside fenced code blocks are ignored", () => {
    const body = ["```sh", "# a shell comment", "```", "", "~~~~", "## not a heading", "```", "~~~~", "#hashtag"].join(
      "\n",
    );
    expect(findBodyHeadingProblems(SOURCE, body)).toEqual([]);
  });

  it("DETAIL-05: every offending line is reported", () => {
    expect(findBodyHeadingProblems(SOURCE, "# One\n\n## Two\n")).toHaveLength(2);
  });
});
