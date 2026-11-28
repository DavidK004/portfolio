import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // eslint-config-next already registers the jsx-a11y plugin; registering it again throws,
    // so only the strict rule set is spread in.
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      "id-length": ["error", { min: 2, exceptions: ["_", "x", "y"] }],
      "id-denylist": ["error", "l", "r", "e", "res", "req", "err", "btn", "idx", "el", "cb", "ctx"],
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
