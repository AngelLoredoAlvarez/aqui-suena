import { openExternal } from "@aqui-suena/ui/shared/utils/open-external";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("openExternal", () => {
  it("opens the url in a new tab without opener or referrer", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { open });

    openExternal("https://example.com/precio");

    expect(open).toHaveBeenCalledWith(
      "https://example.com/precio",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("does nothing when there is no browser window", () => {
    expect(() => openExternal("https://example.com/precio")).not.toThrow();
  });
});
