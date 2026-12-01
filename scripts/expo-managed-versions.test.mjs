import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "apps", "mobile", "package.json"));
const expoDir = dirname(require.resolve("expo/package.json"));
const pins = JSON.parse(readFileSync(join(expoDir, "bundledNativeModules.json"), "utf8"));

const MANIFESTS = [
  "apps/mobile/package.json",
  "packages/ui/package.json",
  "apps/web/package.json",
  "packages/player/package.json",
];
const FIELDS = ["dependencies", "devDependencies", "peerDependencies"];

function catalog() {
  const versions = {};
  let inCatalog = false;

  for (const line of readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split("\n")) {
    if (/^catalog:/.test(line)) {
      inCatalog = true;
      continue;
    }
    if (inCatalog && /^\S/.test(line)) {
      inCatalog = false;
    }
    if (!inCatalog) {
      continue;
    }
    const match = line.match(/^\s+"?([^":\s]+)"?:\s*(\S+)/);
    if (match) {
      versions[match[1]] = match[2];
    }
  }

  return versions;
}

function exact(version) {
  const match = version.match(/(\d+\.\d+\.\d+)/);
  assert.ok(match, `no exact version in "${version}"`);
  return match[1];
}

test("every Expo-managed dependency equals the installed SDK pin", () => {
  const catalogVersions = catalog();
  const seen = new Map();

  for (const manifest of MANIFESTS) {
    const pkg = JSON.parse(readFileSync(join(root, manifest), "utf8"));

    for (const field of FIELDS) {
      for (const [name, raw] of Object.entries(pkg[field] ?? {})) {
        if (!(name in pins)) {
          continue;
        }
        const declared = raw === "catalog:" ? catalogVersions[name] : raw;
        assert.ok(declared, `${manifest} declares ${name} as catalog: without a catalog entry`);
        assert.equal(
          exact(declared),
          exact(pins[name]),
          `${manifest} ${name} is ${declared} but Expo SDK ${require("expo/package.json").version} pins ${pins[name]}`,
        );
        seen.set(name, [...(seen.get(name) ?? []), `${manifest}=${exact(declared)}`]);
      }
    }
  }
});

test("no two workspaces resolve different copies of an Expo-managed module", () => {
  const versions = new Map();

  for (const manifest of MANIFESTS) {
    const pkg = JSON.parse(readFileSync(join(root, manifest), "utf8"));
    const catalogVersions = catalog();

    for (const field of FIELDS) {
      for (const [name, raw] of Object.entries(pkg[field] ?? {})) {
        if (!(name in pins)) {
          continue;
        }
        const declared = raw === "catalog:" ? catalogVersions[name] : raw;
        const values = versions.get(name) ?? new Set();
        values.add(exact(declared));
        versions.set(name, values);
      }
    }
  }

  for (const [name, values] of versions) {
    assert.equal(
      [...values].join(","),
      exact(pins[name]),
      `${name} resolves to ${[...values].join(", ")} across workspaces but Expo pins ${pins[name]}`,
    );
  }
});
