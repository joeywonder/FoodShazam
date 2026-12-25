import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next resolves this marker package at build time; tests don't need it.
      "server-only": path("./tests/server-only.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
