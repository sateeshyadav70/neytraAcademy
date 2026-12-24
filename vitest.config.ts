import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    // Never use the application database for automated cache or limiter tests.
    env: { UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "" },
    globals: true,
    testTimeout: 20000,
    hookTimeout: 20000,
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@/components": path.resolve(__dirname, "./frontend/components"),
      "@/hooks": path.resolve(__dirname, "./frontend/hooks"),
      "@/lib/api": path.resolve(__dirname, "./frontend/lib/api"),
      "@/modules": path.resolve(__dirname, "./backend/modules"),
      "@/config": path.resolve(__dirname, "./backend/config"),
      "@/lib/constants": path.resolve(__dirname, "./src/lib/constants"),
      "@/lib/utilities": path.resolve(__dirname, "./src/lib/utilities"),
      "@/lib": path.resolve(__dirname, "./backend/lib"),
      "@": path.resolve(__dirname, "./src"),
      "server-only": path.resolve(__dirname, "./tests/helpers/server-only-mock.ts"),
    },
  },
});
