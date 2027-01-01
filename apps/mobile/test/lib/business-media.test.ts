import { pickBusinessMedia } from "@aqui-suena/mobile/lib/business-media";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const picker = vi.hoisted(() => ({ launchImageLibraryAsync: vi.fn() }));
const manipulator = vi.hoisted(() => ({ manipulateAsync: vi.fn() }));

vi.mock("expo-image-picker", () => picker);
vi.mock("expo-image-manipulator", () => ({
  manipulateAsync: manipulator.manipulateAsync,
  SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" },
}));

beforeEach(() => {
  picker.launchImageLibraryAsync.mockReset();
  manipulator.manipulateAsync.mockReset().mockResolvedValue({
    uri: "file:///prepared.webp",
    width: 800,
    height: 600,
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("pickBusinessMedia", () => {
  it("returns null when the picker is cancelled", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });

    await expect(pickBusinessMedia()).resolves.toBeNull();
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
  });

  it("returns null when the picker returns no asset", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [] });

    await expect(pickBusinessMedia()).resolves.toBeNull();
  });

  it("prepares a picked image as webp and returns its local uri", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///original.jpg", width: 800, height: 600, mimeType: "image/jpeg" }],
    });

    await expect(pickBusinessMedia()).resolves.toEqual({
      uri: "file:///prepared.webp",
      mimeType: "image/webp",
    });
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith("file:///original.jpg", [], {
      compress: 0.8,
      format: "webp",
    });
  });

  it("resizes landscapes by width and portraits by height past the 1920 px edge", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///wide.jpg", width: 3840, height: 2160 }],
    });

    await pickBusinessMedia();

    expect(manipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///wide.jpg",
      [{ resize: { width: 1920 } }],
      { compress: 0.8, format: "webp" },
    );

    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///tall.jpg", width: 2160, height: 3840 }],
    });

    await pickBusinessMedia();

    expect(manipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///tall.jpg",
      [{ resize: { height: 1920 } }],
      { compress: 0.8, format: "webp" },
    );
  });

  it("falls back to zero dimensions when the asset omits them", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///plain.jpg" }],
    });

    await expect(pickBusinessMedia()).resolves.toEqual({
      uri: "file:///prepared.webp",
      mimeType: "image/webp",
    });
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith("file:///plain.jpg", [], {
      compress: 0.8,
      format: "webp",
    });
  });
});
