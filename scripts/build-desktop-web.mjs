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

export const DEFAULT_API_BASE_URL = "http://localhost:3001";
export const DEFAULT_STREAM_BASE_URL = "https://aqui-suena-staging.17labs.workers.dev";

export function desktopWebBuildPlan(env = process.env, root = repoRoot) {
  const apiBaseUrl = env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;
  const streamBaseUrl = env.NEXT_PUBLIC_STREAM_BASE_URL || DEFAULT_STREAM_BASE_URL;
  const warnings = [];

  if (!env.NEXT_PUBLIC_API_BASE_URL) {
    warnings.push(
      `warning: NEXT_PUBLIC_API_BASE_URL is unset, baking ${DEFAULT_API_BASE_URL}.\n` +
        "         A packaged app pointing at localhost is a development artifact, not a release.",
    );
  }

  if (!env.NEXT_PUBLIC_STREAM_BASE_URL) {
    warnings.push(
      `warning: NEXT_PUBLIC_STREAM_BASE_URL is unset, baking ${DEFAULT_STREAM_BASE_URL}.\n` +
        "         Desktop consumes the temporary test-stream fixtures from the deployed web origin.",
    );
  }

  const outDir = resolve(root, "apps/web/out");

  return {
    commands: [{ command: "pnpm", args: ["--filter", "web", "build"] }],
    env: {
      ...env,
      STATIC_EXPORT: "1",
      NEXT_PUBLIC_API_BASE_URL: apiBaseUrl,
      NEXT_PUBLIC_STREAM_BASE_URL: streamBaseUrl,
      SKIP_TEST_STREAMS: "1",
    },
    warnings,
    // Fixtures load from the deployed stream base, not the Tauri bundle.
    cleanup: [resolve(outDir, "test-streams")],
  };
}

export function runDesktopWebBuild({
  env = process.env,
  root = repoRoot,
  platform = process.platform,
  spawn = spawnSync,
  remove = rmSync,
  warn = (message) => console.warn(message),
  exit = (code) => process.exit(code),
} = {}) {
  const plan = desktopWebBuildPlan(env, root);

  for (const warning of plan.warnings) {
    warn(warning);
  }

  for (const { command, args } of plan.commands) {
    const result = spawn(command, args, {
      stdio: "inherit",
      env: plan.env,
      // pnpm is a .cmd shim on Windows.
      shell: platform === "win32",
    });

    if (result.status !== 0) {
      const code = result.status ?? 1;

      exit(code);
      return { status: code, cleanup: false };
    }
  }

  for (const path of plan.cleanup) {
    remove(path, { recursive: true, force: true });
  }

  exit(0);

  return { status: 0, cleanup: true };
}

function isInvokedDirectly() {
  return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  runDesktopWebBuild();
}
