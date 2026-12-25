import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { maybeReexecUnderInfisical } from "./with-staging-infisical.mjs";

export function staticExportEnv(apiBaseUrl) {
  return {
    STATIC_EXPORT: "1",
    NEXT_PUBLIC_API_BASE_URL: apiBaseUrl,
  };
}

export function deployArgs() {
  return ["exec", "wrangler", "deploy"];
}

async function main() {
  await maybeReexecUnderInfisical();

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  if (!apiBaseUrl) {
    console.error(
      "error: NEXT_PUBLIC_API_BASE_URL is required (the deployed API Worker URL).\n" +
        "       run with the staging environment: pnpm exec infisical run --env staging -- pnpm deploy:web\n" +
        "       or set NEXT_PUBLIC_API_BASE_URL=https://aqui-suena-api-staging.17labs.workers.dev",
    );
    process.exit(1);
  }

  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const webDir = resolve(repoRoot, "apps/web");

  const build = spawnSync("pnpm", ["--filter", "web", "build"], {
    cwd: repoRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      ...staticExportEnv(apiBaseUrl),
    },
    shell: process.platform === "win32",
  });
  if (build.status !== 0) process.exit(build.status ?? 1);

  const deploy = spawnSync("pnpm", deployArgs(), {
    cwd: webDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (deploy.status !== 0) process.exit(deploy.status ?? 1);

  console.log(
    "\nWeb Worker deployed. If the Worker name or workers.dev subdomain changed, update ALLOWED_ORIGINS\n" +
      "in packages/api/wrangler.toml, packages/api/r2-cors.json, Infisical staging and Supabase Auth.",
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
