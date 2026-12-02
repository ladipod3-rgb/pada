import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Next enforces this at build time; in tests it only needs to resolve.
      "server-only": path.resolve(import.meta.dirname, "tests/empty.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Always the embedded database, even if the shell has a real DATABASE_URL.
    env: { DATABASE_URL: "" },
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
