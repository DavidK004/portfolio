import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // eslint-config-next already registers the jsx-a11y plugin (for these extensions only); registering it
    // again throws, so only the strict rule set is spread in.
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: jsxA11y.flatConfigs.strict.rules,
  },
  {
    rules: {
      "id-length": ["error", { min: 2, exceptions: ["_", "x", "y"] }],
      "id-denylist": ["error", "l", "r", "e", "res", "req", "err", "btn", "idx", "el", "cb", "ctx"],
    },
  },
  {
    // Lighthouse CI only loads CommonJS configs, and "type": "module" rules out .js.
    files: ["**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // CONTENT-12: pages read content only through @/lib/content. A regex, not a glob: `**/content` would also match `@/lib/content`.
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    ignores: ["src/lib/content/**", "content/**", "tests/**", "scripts/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(?:\\.\\./)+content(?:/|$)|^@content(?:/|$)|^content/",
              message: "Read content through @/lib/content (CONTENT-12).",
            },
            {
              // Lookahead excludes only the client-safe entry point.
              regex: "^@/lib/content/(?!shared$).+",
              message:
                "Import @/lib/content (server) or @/lib/content/shared (client-safe), not data-layer internals (CONTENT-12).",
            },
          ],
        },
      ],
    },
  },
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    ".lighthouseci/**",
    "content-drafts/**",
    ".superpowers/**",
  ]),
]);

export default eslintConfig;
