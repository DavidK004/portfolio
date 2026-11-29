// The commit a build was made from, rendered as <meta name="version"> (OPS-03).
// Coolify passes SOURCE_COMMIT as a build arg; CI sets it to github.sha. Anything else is a local build.

const COMMIT_SHA = /^[0-9a-f]{7,40}$/;

export function buildVersion(env: { SOURCE_COMMIT?: string }): string {
  const candidate = env.SOURCE_COMMIT?.trim().toLowerCase() ?? "";
  return COMMIT_SHA.test(candidate) ? candidate : "dev";
}
