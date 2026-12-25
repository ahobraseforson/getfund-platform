import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Each file boots its own in-process Postgres; give it room.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
