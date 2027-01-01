import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { easPlan, runEas } from "./eas.mjs";

const EAS_CLI = [
  "dlx",
  "--allow-build=dtrace-provider",
  "--allow-build=protobufjs",
  "eas-cli@latest",
];

describe("easPlan", () => {
  it("runs the pinned EAS CLI from the mobile app", () => {
    const plan = easPlan({ args: ["build", "--platform", "android"], platform: "linux" });

    assert.equal(plan.command, "pnpm");
    assert.deepEqual(plan.args, [...EAS_CLI, "build", "--platform", "android"]);
    assert.match(plan.cwd, /apps[\\/]mobile$/u);
    assert.equal(plan.shell, false);
  });

  it("passes no extra arguments by default", () => {
    assert.deepEqual(easPlan().args, EAS_CLI);
  });

  it("uses the pnpm shell shim on Windows", () => {
    assert.equal(easPlan({ platform: "win32" }).shell, true);
  });
});

describe("runEas", () => {
  it("runs the planned command and propagates its exit code", () => {
    const calls = [];
    const exits = [];

    const code = runEas({
      args: ["whoami"],
      platform: "linux",
      spawn: (command, args, options) => {
        calls.push({ command, args, options });
        return { status: 3 };
      },
      exit: (value) => exits.push(value),
    });

    assert.equal(code, 3);
    assert.deepEqual(exits, [3]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, "pnpm");
    assert.deepEqual(calls[0].args, [...EAS_CLI, "whoami"]);
    assert.equal(calls[0].options.stdio, "inherit");
    assert.match(calls[0].options.cwd, /apps[\\/]mobile$/u);
  });

  it("exits with 1 when the CLI cannot be spawned", () => {
    const errors = [];
    const exits = [];

    const code = runEas({
      spawn: () => ({ error: new Error("ENOENT") }),
      exit: (value) => exits.push(value),
      error: (message) => errors.push(message),
    });

    assert.equal(code, 1);
    assert.deepEqual(exits, [1]);
    assert.deepEqual(errors, ["error: could not run pnpm: ENOENT"]);
  });

  it("treats a missing status as a failure", () => {
    const exits = [];

    const code = runEas({
      spawn: () => ({ status: null }),
      exit: (value) => exits.push(value),
    });

    assert.equal(code, 1);
    assert.deepEqual(exits, [1]);
  });
});
