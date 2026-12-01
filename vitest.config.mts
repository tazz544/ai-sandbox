import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    // e2e/ holds the Playwright tests (npm run test:e2e).
    exclude: [...configDefaults.exclude, ".next/**", "e2e/**"],
    passWithNoTests: true,
    coverage: {
      // NFR-09: the rule engine and the route geometry keep >= 90% coverage.
      // Measured by `npm run test`, which the full gate runs.
      provider: "v8",
      include: ["src/domain/**/*.ts"],
      exclude: ["src/domain/**/*.test.ts"],
      reporter: ["text", "html"],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
