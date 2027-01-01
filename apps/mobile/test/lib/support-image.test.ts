import { pickSupportImage } from "@aqui-suena/mobile/lib/support-image";
import { beforeEach, describe, expect, it, vi } from "vitest";

const picker = vi.hoisted(() => ({ launchImageLibraryAsync: vi.fn() }));
const manipulator = vi.hoisted(() => ({ manipulateAsync: vi.fn() }));

vi.mock("expo-image-picker", () => picker);
vi.mock("expo-image-manipulator", () => ({
  manipulateAsync: manipulator.manipulateAsync,
  SaveFormat: { JPEG: "jpeg", PNG: "png", WEBP: "webp" },
}));

const SMALL = "a".repeat(1000);
const TOO_BIG = "a".repeat(2_666_668);

function asset(width: number, height: number) {
  return { canceled: false, assets: [{ uri: "file:///picked.jpg", width, height }] };
}

beforeEach(() => {
  picker.launchImageLibraryAsync.mockReset();
  manipulator.manipulateAsync.mockReset();
});

describe("pickSupportImage", () => {
  it("launches the picker for images and returns null when cancelled", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });

    await expect(pickSupportImage()).resolves.toBeNull();
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ["images"],
      allowsEditing: false,
      exif: false,
      quality: 1,
    });
    expect(manipulator.manipulateAsync).not.toHaveBeenCalled();
  });

  it("returns null when the picker reports no asset", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [] });

    await expect(pickSupportImage()).resolves.toBeNull();
  });

  it("compresses an image within the edge limit without resizing", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(800, 600));
    manipulator.manipulateAsync.mockResolvedValue({ base64: SMALL });

    await expect(pickSupportImage()).resolves.toEqual({ mime: "image/jpeg", data: SMALL });
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith("file:///picked.jpg", [], {
      compress: 0.7,
      format: "jpeg",
      base64: true,
    });
  });

  it("resizes a large landscape image by width and a portrait one by height", async () => {
    picker.launchImageLibraryAsync;
    picker.launchImageLibraryAsync.mockResolvedValue(asset(2048, 1024));
    manipulator.manipulateAsync.mockResolvedValue({ base64: SMALL });

    await pickSupportImage();
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith(
      "file:///picked.jpg",
      [{ resize: { width: 1024 } }],
      expect.objectContaining({ base64: true }),
    );

    picker.launchImageLibraryAsync.mockResolvedValue(asset(1024, 2048));

    await pickSupportImage();
    expect(manipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///picked.jpg",
      [{ resize: { height: 1024 } }],
      expect.objectContaining({ base64: true }),
    );
  });

  it("returns null when the manipulation has no base64", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(800, 600));
    manipulator.manipulateAsync.mockResolvedValue({ base64: undefined });

    await expect(pickSupportImage()).resolves.toBeNull();
  });

  it("re-encodes a too-large result at 768 px and 0.5 quality", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(4000, 3000));
    manipulator.manipulateAsync
      .mockResolvedValueOnce({ base64: TOO_BIG })
      .mockResolvedValueOnce({ base64: SMALL });

    await expect(pickSupportImage()).resolves.toEqual({ mime: "image/jpeg", data: SMALL });
    expect(manipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///picked.jpg",
      [{ resize: { width: 768 } }],
      { compress: 0.5, format: "jpeg", base64: true },
    );
  });

  it("re-encodes a too-large portrait image by height and handles omitted dimensions", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(3000, 4000));
    manipulator.manipulateAsync
      .mockResolvedValueOnce({ base64: TOO_BIG })
      .mockResolvedValueOnce({ base64: SMALL });

    await expect(pickSupportImage()).resolves.toEqual({ mime: "image/jpeg", data: SMALL });
    expect(manipulator.manipulateAsync).toHaveBeenLastCalledWith(
      "file:///picked.jpg",
      [{ resize: { height: 768 } }],
      { compress: 0.5, format: "jpeg", base64: true },
    );

    picker.launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///plain.jpg" }],
    });
    manipulator.manipulateAsync.mockReset().mockResolvedValue({ base64: SMALL });

    await expect(pickSupportImage()).resolves.toEqual({ mime: "image/jpeg", data: SMALL });
    expect(manipulator.manipulateAsync).toHaveBeenCalledWith(
      "file:///plain.jpg",
      [],
      expect.any(Object),
    );
  });

  it("throws when the re-encoded image has no base64", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(4000, 3000));
    manipulator.manipulateAsync
      .mockResolvedValueOnce({ base64: TOO_BIG })
      .mockResolvedValueOnce({ base64: undefined });

    await expect(pickSupportImage()).rejects.toThrow("image is too large");
  });

  it("throws when the re-encoded image is still too large", async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(asset(4000, 3000));
    manipulator.manipulateAsync
      .mockResolvedValueOnce({ base64: TOO_BIG })
      .mockResolvedValueOnce({ base64: TOO_BIG });

    await expect(pickSupportImage()).rejects.toThrow("image is too large");
  });
});
