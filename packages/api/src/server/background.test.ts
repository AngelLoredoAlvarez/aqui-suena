import { noopBackgroundTasks, waitUntilBackground } from "@aqui-suena/api/server/background";
import { describe, expect, it, vi } from "vitest";

describe("waitUntilBackground", () => {
  it("forwards the task to ctx.waitUntil", () => {
    const waitUntil = vi.fn();
    const ctx = { waitUntil } as unknown as ExecutionContext;
    const task = Promise.resolve("done");

    waitUntilBackground(ctx).run(task);

    expect(waitUntil).toHaveBeenCalledWith(task);
  });
});

describe("noopBackgroundTasks", () => {
  it("runs without doing anything", () => {
    expect(() => noopBackgroundTasks.run(Promise.resolve())).not.toThrow();
  });
});
