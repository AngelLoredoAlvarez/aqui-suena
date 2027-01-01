import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runWebBuild } from "./web-build.mjs";

function recorder({ failAt } = {}) {
  const calls = [];
  const step = (name, result) => () => {
    calls.push(name);

    if (failAt === name) throw new Error(`${name} failed`);

    return result;
  };

  return { calls, step };
}

describe("runWebBuild", () => {
  it("builds, prunes, defers and always cleans the preview in order", () => {
    const { calls, step } = recorder({});
    const result = runWebBuild({
      build: step("build"),
      prune: step("prune", ["banner.png"]),
      defer: step("defer", { status: "deferred", scripts: ["a.js"] }),
      cleanup: step("cleanup"),
    });

    assert.deepEqual(calls, ["build", "prune", "defer", "cleanup"]);
    assert.deepEqual(result, {
      pruned: ["banner.png"],
      deferred: { status: "deferred", scripts: ["a.js"] },
    });
  });

  it("cleans the preview and stops when the build fails", () => {
    const { calls, step } = recorder({ failAt: "build" });

    assert.throws(
      () =>
        runWebBuild({
          build: step("build"),
          prune: step("prune"),
          defer: step("defer"),
          cleanup: step("cleanup"),
        }),
      /build failed/,
    );
    assert.deepEqual(calls, ["build", "cleanup"]);
  });

  it("cleans the preview when deferral fails", () => {
    const { calls, step } = recorder({ failAt: "defer" });

    assert.throws(
      () =>
        runWebBuild({
          build: step("build"),
          prune: step("prune"),
          defer: step("defer"),
          cleanup: step("cleanup"),
        }),
      /defer failed/,
    );
    assert.deepEqual(calls, ["build", "prune", "defer", "cleanup"]);
  });
});
