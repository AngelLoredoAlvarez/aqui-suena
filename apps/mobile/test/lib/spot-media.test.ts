import { pickSpotAudio } from "@aqui-suena/mobile/lib/spot-media";
import { beforeEach, describe, expect, it, vi } from "vitest";

const picker = vi.hoisted(() => ({ getDocumentAsync: vi.fn() }));

vi.mock("expo-document-picker", () => picker);

beforeEach(() => {
  picker.getDocumentAsync.mockReset();
});

describe("pickSpotAudio", () => {
  it("requests mp3 documents and maps the selected asset", async () => {
    picker.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: "file:///spot.mp3",
          name: "Spot desayunos.mp3",
          mimeType: "audio/mpeg",
          size: 4096,
        },
      ],
    });

    await expect(pickSpotAudio()).resolves.toEqual({
      uri: "file:///spot.mp3",
      fileName: "Spot desayunos.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 4096,
      durationSeconds: null,
    });
    expect(picker.getDocumentAsync).toHaveBeenCalledWith({
      type: "audio/mpeg",
      copyToCacheDirectory: true,
      multiple: false,
    });
  });

  it("returns null when the picker is cancelled or empty", async () => {
    picker.getDocumentAsync.mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pickSpotAudio()).resolves.toBeNull();

    picker.getDocumentAsync.mockResolvedValueOnce({ canceled: false, assets: [] });
    await expect(pickSpotAudio()).resolves.toBeNull();
  });

  it("defaults the mime type and size when the asset omits them", async () => {
    picker.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file:///spot.mp3", name: "spot.mp3" }],
    });

    await expect(pickSpotAudio()).resolves.toEqual({
      uri: "file:///spot.mp3",
      fileName: "spot.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: null,
      durationSeconds: null,
    });
  });
});
