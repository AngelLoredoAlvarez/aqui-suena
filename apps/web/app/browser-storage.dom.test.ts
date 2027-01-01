// @vitest-environment jsdom
import { optionalLocalStorage } from "@aqui-suena/web/app/browser-storage";
import { describe, expect, it } from "vitest";

describe("optionalLocalStorage (browser)", () => {
  it("returns the window storage on the client", () => {
    expect(optionalLocalStorage()).toBe(window.localStorage);
  });
});
