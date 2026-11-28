import type * as zod from "zod";

export class ContentValidationError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(`Invalid content:\n${problems.join("\n")}`);
    this.name = "ContentValidationError";
    this.problems = problems;
  }
}

export function formatIssuePath(path: ReadonlyArray<PropertyKey>): string {
  if (path.length === 0) return "(root)";
  let result = "";
  for (const segment of path) {
    if (typeof segment === "number") {
      result += `[${segment}]`;
    } else {
      const key = String(segment);
      result += result === "" ? key : `.${key}`;
    }
  }
  return result;
}

export function parseContent<Schema extends zod.ZodType>(
  schema: Schema,
  input: unknown,
  source: string,
): zod.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new ContentValidationError(
    result.error.issues.map((issue) => `${source} at ${formatIssuePath(issue.path)}: ${issue.message}`),
  );
}
