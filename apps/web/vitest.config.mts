import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const webRoot = fileURLToPath(new URL("./", import.meta.url));
const uiRoot = fileURLToPath(new URL("../../packages/ui/src", import.meta.url));
const apiSrc = fileURLToPath(new URL("../../packages/api/src", import.meta.url));

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: [
      {
        find: "@aqui-suena/ui/player-landing/components/landing-header",
        replacement: fileURLToPath(
          new URL(
            "../../packages/ui/src/player-landing/components/landing-header.tsx",
            import.meta.url,
          ),
        ),
      },
      {
        find: "@aqui-suena/ui/player-landing",
        replacement: fileURLToPath(
          new URL("../../packages/ui/src/player-landing/index.ts", import.meta.url),
        ),
      },
      { find: "@aqui-suena/ui", replacement: uiRoot },
      { find: "@aqui-suena/web", replacement: webRoot },
      {
        find: "@aqui-suena/api/categories",
        replacement: `${apiSrc}/domain/directory/contracts/categories.ts`,
      },
      { find: "@aqui-suena/api", replacement: apiSrc },
    ],
  },
  test: {
    environment: "node",
    pool: "threads",
    include: ["app/**/*.test.{ts,tsx,mjs}"],
    setupFiles: ["./test-setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      // The web app is a thin shell. page.tsx, providers.tsx, layout.tsx and
      // boot-splash.tsx are Next.js entrypoints and presentational components
      // whose logic delegates to @aqui-suena/ui and @aqui-suena/player (covered
      // there at 86-100%). Coverage is scoped to the app-owned logic files (.ts):
      // tray-runtime.ts and tray-bridge.ts, both fully covered. The node-only
      // environment does not render React components, and rolldown cannot parse
      // uncovered .tsx files, so the .tsx entrypoints are deliberately out of scope.
      include: ["app/**/*.ts", "app/**/page.tsx"],
      exclude: ["**/*.test.ts"],
      // Baseline on 2026-11-26: statements 100, branches 100,
      // functions 100, lines 100. Thresholds sit ~2 points below.
      thresholds: {
        statements: 98,
        branches: 96,
        functions: 98,
        lines: 98,
      },
    },
  },
});
