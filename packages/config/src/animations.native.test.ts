import { animations as webAnimations } from "@tamagui/config/v5-css";
import { describe, expect, it, vi } from "vitest";

// `@tamagui/config/v5-rn` builds the React Native animation driver and throws
// when it is loaded on web, so the native entry point is checked against a
// stubbed preset: the module is a re-export and this pins which preset it is.
vi.mock("@tamagui/config/v5-rn", () => ({ animations: { nativePreset: true } }));

describe("native animations", () => {
  it("re-exports the react-native animation presets instead of the CSS ones", async () => {
    const native = await import("@aqui-suena/config/animations.native");

    expect(native.animations).toEqual({ nativePreset: true });
    expect(native.animations).not.toEqual(webAnimations);
  });
});
