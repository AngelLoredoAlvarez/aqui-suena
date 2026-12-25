#!/usr/bin/env node
// Runs a command with the staging Infisical secrets injected, so standalone dev
// entry points point at staging like `pnpm dev` does. Falls back to the plain
// command when secrets are already present, in CI, or without the Infisical CLI.
import { spawnSync } from "node:child_process";
import { maybeReexecCommandUnderInfisical } from "./with-staging-infisical.mjs";

const [command, ...args] = process.argv.slice(2);

if (!command) {
  console.error("usage: node scripts/run-with-staging.mjs <command> [args...]");
  process.exit(1);
}

await maybeReexecCommandUnderInfisical(command, args);

const result = spawnSync(command, args, {
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (result.error) {
  console.error(`error: could not run ${command}: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
