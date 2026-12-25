import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { deployArgs, staticExportEnv } from "./deploy-web.mjs";

test("builds the static export with the API URL baked in", () => {
  assert.deepEqual(staticExportEnv("https://api.example"), {
    STATIC_EXPORT: "1",
    NEXT_PUBLIC_API_BASE_URL: "https://api.example",
  });
});

test("deploys the Worker from the web workspace", () => {
  assert.deepEqual(deployArgs(), ["exec", "wrangler", "deploy"]);
});

test("fails clearly when the API base URL is missing", () => {
  const result = spawnSync(process.execPath, ["scripts/deploy-web.mjs"], {
    encoding: "utf8",
    env: { ...process.env, CI: "1", NEXT_PUBLIC_API_BASE_URL: "" },
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /NEXT_PUBLIC_API_BASE_URL is required/);
});
