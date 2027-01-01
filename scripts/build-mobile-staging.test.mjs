import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./build-mobile-staging.mjs", import.meta.url));

function run(args, env = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

describe("build-mobile-staging", () => {
  it("prints the staging endpoints and planned commands in dry-run mode", () => {
    const result = run(["--dry-run"], {
      EXPO_PUBLIC_API_BASE_URL: "",
      EXPO_PUBLIC_STREAM_BASE_URL: "",
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /staging API base:\s+https:\/\//u);
    assert.match(result.stdout, /staging stream base:\s+https:\/\//u);
    assert.match(
      result.stdout,
      /would run: pnpm --filter mobile exec expo prebuild --platform android --clean --no-install/u,
    );
    assert.match(
      result.stdout,
      /would run: \(cwd apps\/mobile\/android\) \.\/gradlew assembleRelease/u,
    );
    assert.match(result.stdout, /would copy: .*app-release\.apk -> .*aqui-suena-staging\.apk/u);
  });

  it("rejects an endpoint override that is not an absolute http(s) URL", () => {
    const result = run(["--dry-run"], { EXPO_PUBLIC_API_BASE_URL: "not-a-url" });

    assert.equal(result.status, 1);
    assert.match(result.stderr, /EXPO_PUBLIC_API_BASE_URL must be an absolute http\(s\) URL/u);
  });
});
