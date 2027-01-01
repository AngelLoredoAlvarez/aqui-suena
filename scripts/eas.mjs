// Runs the EAS CLI from the app directory with the two lifecycle scripts that
// pnpm 12 blocks by default. EAS commands must run from apps/mobile in this
// monorepo, so the wrapper pins that working directory and works from any cwd.
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const EAS_CLI = [
  "dlx",
  "--allow-build=dtrace-provider",
  "--allow-build=protobufjs",
  "eas-cli@latest",
];

export function easPlan({ args = [], platform = process.platform, root = repoRoot } = {}) {
  return {
    command: "pnpm",
    args: [...EAS_CLI, ...args],
    cwd: resolve(root, "apps/mobile"),
    shell: platform === "win32",
  };
}

export function runEas({
  args = [],
  platform = process.platform,
  spawn = spawnSync,
  exit = (code) => process.exit(code),
  error = (message) => console.error(message),
  root = repoRoot,
} = {}) {
  const plan = easPlan({ args, platform, root });
  const result = spawn(plan.command, plan.args, {
    cwd: plan.cwd,
    stdio: "inherit",
    shell: plan.shell,
  });

  if (result.error) {
    error(`error: could not run pnpm: ${result.error.message}`);
    exit(1);
    return 1;
  }

  const code = result.status ?? 1;

  exit(code);
  return code;
}

function isInvokedDirectly() {
  return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  runEas({ args: process.argv.slice(2) });
}
