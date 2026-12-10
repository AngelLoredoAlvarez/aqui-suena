import mobilePackage from "@aqui-suena/mobile/package.json";
import { describe, expect, it } from "vitest";

describe("expo-media-library mobile setup", () => {
  it("declares the native module so its config plugin resolves from the app", async () => {
    expect(mobilePackage.dependencies?.["expo-media-library"]).toBeTruthy();

    const plugin = await import("expo-media-library/plugin");

    expect(plugin).toBeTruthy();
  });
});
