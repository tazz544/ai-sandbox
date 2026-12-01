import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // ADR-0008: the domain layer is framework-free TypeScript.
  {
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message: "src/domain is framework-free (ADR-0008).",
            },
            {
              name: "react-dom",
              message: "src/domain is framework-free (ADR-0008).",
            },
            {
              name: "next",
              message: "src/domain is framework-free (ADR-0008).",
            },
          ],
          patterns: [
            {
              group: ["react/*", "react-dom/*", "next/*"],
              message: "src/domain is framework-free (ADR-0008).",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Test output:
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
