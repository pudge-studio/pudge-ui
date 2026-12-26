import { defineConfig } from "vitest/config";

// Run the TypeScript tests in src only; the build also copies compiled tests into dist.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
