// @vitest-environment node
import { optionalLocalStorage } from "@aqui-suena/web/app/browser-storage";
import { describe, expect, it } from "vitest";

describe("optionalLocalStorage", () => {
  it("returns undefined without a window (server render)", () => {
    expect(optionalLocalStorage()).toBeUndefined();
  });
});
