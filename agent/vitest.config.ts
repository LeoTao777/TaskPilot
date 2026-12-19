import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@taskpilot/agent-core": fileURLToPath(
        new URL("./packages/agent-core/src/index.ts", import.meta.url),
      ),
      "@taskpilot/agent-shared": fileURLToPath(
        new URL("./packages/agent-shared/src/index.ts", import.meta.url),
      ),
      "@taskpilot/agent-tools": fileURLToPath(
        new URL("./packages/agent-tools/src/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
