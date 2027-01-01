import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyLandingHydrationDeferral } from "./defer-landing-hydration.mjs";
import { cleanupLandingPreview } from "./generate-landing-preview.mjs";
import { pruneStaticExport } from "./prune-static-export.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webDir = path.join(repoRoot, "apps/web");
const outDir = path.join(webDir, "out");

function runNextBuild() {
  const require = createRequire(path.join(webDir, "package.json"));
  const nextBin = require.resolve("next/dist/bin/next");
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: webDir,
    stdio: "inherit",
  });

  if (result.status !== 0) {
    throw new Error(`next build failed with status ${result.status ?? "unknown"}`);
  }
}

export function runWebBuild({
  build = runNextBuild,
  prune = () => pruneStaticExport(outDir),
  defer = () => applyLandingHydrationDeferral(),
  cleanup = () => cleanupLandingPreview(),
} = {}) {
  try {
    build();

    const pruned = prune();
    const deferred = defer();

    return { pruned, deferred };
  } finally {
    cleanup();
  }
}

function isInvokedDirectly() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  try {
    const result = runWebBuild();

    if (result.deferred.status === "deferred") {
      console.log(
        `deferred ${result.deferred.scripts.length} landing scripts for mobile interaction hydration`,
      );
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
