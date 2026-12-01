import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

function minor(version) {
  const [major, minor] = version.split(".");
  return `${major}.${minor}`;
}

function lockedTauriVersion() {
  const lock = readFileSync(join(root, "apps", "desktop", "src-tauri", "Cargo.lock"), "utf8");
  const match = lock.match(/^name = "tauri"\nversion = "([^"]+)"/m);

  assert.ok(match, "Cargo.lock has no tauri crate entry");

  return match[1];
}

test("the Tauri CLI, the Tauri JS API and the tauri crate share one minor version", () => {
  const cli = readJson("apps/desktop/package.json").devDependencies["@tauri-apps/cli"];
  const api = readJson("apps/web/package.json").dependencies["@tauri-apps/api"];
  const crate = lockedTauriVersion();

  assert.ok(cli, "apps/desktop does not declare @tauri-apps/cli");
  assert.ok(api, "apps/web does not declare @tauri-apps/api");
  assert.equal(minor(cli), minor(api), `CLI ${cli} and JS API ${api} are on different minors`);
  assert.equal(
    minor(api),
    minor(crate),
    `JS API ${api} and crate ${crate} are on different minors`,
  );
});
