import { deviceFontScale } from "@aqui-suena/ui/shared/utils/device-font-scale";
import { describe, expect, it } from "vitest";

describe("deviceFontScale", () => {
  it("keeps the shared font scale at the platform default", () => {
    expect(deviceFontScale).toBe(1);
  });
});
