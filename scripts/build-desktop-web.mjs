// Builds the web app as a static export for the Tauri bundle.
//
// Cross-platform on purpose: the desktop package calls this through pnpm, so
// the build mode travels as an env var instead of `FOO=1 cmd` shell syntax,
// which does not exist on Windows.
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = resolve(repoRoot, "apps/web/out");
const DEFAULT_API_BASE_URL = "http://localhost:3001";
const DEFAULT_STREAM_BASE_URL = "https://aqui-suena-staging.17labs.workers.dev";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;
const streamBaseUrl = process.env.NEXT_PUBLIC_STREAM_BASE_URL || DEFAULT_STREAM_BASE_URL;

if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
  console.warn(
    `warning: NEXT_PUBLIC_API_BASE_URL is unset, baking ${DEFAULT_API_BASE_URL}.\n` +
      "         A packaged app pointing at localhost is a development artifact, not a release.",
  );
}

if (!process.env.NEXT_PUBLIC_STREAM_BASE_URL) {
  console.warn(
    `warning: NEXT_PUBLIC_STREAM_BASE_URL is unset, baking ${DEFAULT_STREAM_BASE_URL}.\n` +
      "         Desktop consumes the temporary test-stream fixtures from the deployed web origin.",
  );
}

const result = spawnSync("pnpm", ["--filter", "web", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    STATIC_EXPORT: "1",
    NEXT_PUBLIC_API_BASE_URL: apiBaseUrl,
    NEXT_PUBLIC_STREAM_BASE_URL: streamBaseUrl,
    SKIP_TEST_STREAMS: "1",
  },
  // pnpm is a .cmd shim on Windows.
  shell: process.platform === "win32",
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// Fixtures load from the deployed stream base, not the Tauri bundle.
rmSync(resolve(outDir, "test-streams"), { recursive: true, force: true });

process.exit(0);
