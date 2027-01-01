import assert from "node:assert/strict";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  DEFAULT_API_BASE_URL,
  DEFAULT_STREAM_BASE_URL,
  desktopWebBuildPlan,
  runDesktopWebBuild,
} from "./build-desktop-web.mjs";

describe("desktopWebBuildPlan", () => {
  it("bakes the documented defaults and warns when the endpoints are unset", () => {
    const plan = desktopWebBuildPlan({});

    assert.equal(plan.env.STATIC_EXPORT, "1");
    assert.equal(plan.env.SKIP_TEST_STREAMS, "1");
    assert.equal(plan.env.NEXT_PUBLIC_API_BASE_URL, DEFAULT_API_BASE_URL);
    assert.equal(plan.env.NEXT_PUBLIC_STREAM_BASE_URL, DEFAULT_STREAM_BASE_URL);
    assert.equal(plan.warnings.length, 2);
    assert.match(
      plan.warnings[0],
      /NEXT_PUBLIC_API_BASE_URL is unset, baking http:\/\/localhost:3001/u,
    );
    assert.match(plan.warnings[1], /NEXT_PUBLIC_STREAM_BASE_URL is unset/u);
  });

  it("keeps caller endpoints and stays quiet when both are set", () => {
    const plan = desktopWebBuildPlan({
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.com",
      NEXT_PUBLIC_STREAM_BASE_URL: "https://stream.example.com",
    });

    assert.equal(plan.env.NEXT_PUBLIC_API_BASE_URL, "https://api.example.com");
    assert.equal(plan.env.NEXT_PUBLIC_STREAM_BASE_URL, "https://stream.example.com");
    assert.deepEqual(plan.warnings, []);
  });

  it("builds the web app as a static export and removes the stream fixtures", () => {
    const plan = desktopWebBuildPlan({}, "/repo");

    assert.deepEqual(plan.commands, [{ command: "pnpm", args: ["--filter", "web", "build"] }]);
    assert.deepEqual(plan.cleanup, [resolve("/repo", "apps/web/out/test-streams")]);
  });
});

describe("runDesktopWebBuild", () => {
  it("spawns the web build with the static export env and cleans up afterwards", () => {
    const calls = [];
    const removed = [];
    const warnings = [];
    const exits = [];

    const result = runDesktopWebBuild({
      env: { PATH: "/usr/bin" },
      root: "/repo",
      platform: "linux",
      spawn: (command, args, options) => {
        calls.push({ command, args, options });
        return { status: 0 };
      },
      remove: (path, options) => removed.push({ path, options }),
      warn: (message) => warnings.push(message),
      exit: (code) => exits.push(code),
    });

    assert.deepEqual(result, { status: 0, cleanup: true });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, "pnpm");
    assert.deepEqual(calls[0].args, ["--filter", "web", "build"]);
    assert.equal(calls[0].options.env.STATIC_EXPORT, "1");
    assert.equal(calls[0].options.shell, false);
    assert.equal(warnings.length, 2);
    assert.deepEqual(removed, [
      {
        path: resolve("/repo", "apps/web/out/test-streams"),
        options: { recursive: true, force: true },
      },
    ]);
    assert.deepEqual(exits, [0]);
  });

  it("uses the shell shim on Windows", () => {
    let shell = null;

    runDesktopWebBuild({
      env: {},
      platform: "win32",
      spawn: (_command, _args, options) => {
        shell = options.shell;
        return { status: 0 };
      },
      remove: () => {},
      warn: () => {},
      exit: () => {},
    });

    assert.equal(shell, true);
  });

  it("stops before cleaning up when the build fails", () => {
    const removed = [];
    const exits = [];

    const result = runDesktopWebBuild({
      env: {},
      spawn: () => ({ status: 2 }),
      remove: (path) => removed.push(path),
      warn: () => {},
      exit: (code) => exits.push(code),
    });

    assert.deepEqual(result, { status: 2, cleanup: false });
    assert.deepEqual(removed, []);
    assert.deepEqual(exits, [2]);
  });

  it("treats a missing build status as a failure", () => {
    const exits = [];

    runDesktopWebBuild({
      env: {},
      spawn: () => ({ status: null }),
      remove: () => {},
      warn: () => {},
      exit: (code) => exits.push(code),
    });

    assert.deepEqual(exits, [1]);
  });
});
