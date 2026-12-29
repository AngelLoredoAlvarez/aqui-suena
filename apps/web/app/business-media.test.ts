import { pickBusinessImage, prepareBusinessImage } from "@aqui-suena/web/app/business-media";
import { afterEach, describe, expect, it, vi } from "vitest";

let readerResult: unknown = "data:image/webp;base64,AAAA";
let readerError = false;

class FakeFileReader {
  result: unknown = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  readAsDataURL(): void {
    this.result = readerResult;

    if (readerError) {
      this.onerror?.();
      return;
    }

    this.onload?.();
  }
}

type BlobStub = { size: number; type?: string } | null;

function stubImage(options: {
  blobs?: BlobStub[];
  context?: unknown;
  width?: number;
  height?: number;
}) {
  const drawImage = vi.fn();
  const close = vi.fn();
  const blobs = options.blobs ?? [{ size: 100, type: "image/webp" }];
  let encodeCall = 0;

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => (options.context === undefined ? { drawImage } : options.context)),
    toBlob: vi.fn((callback: (blob: Blob | null) => void, type: string) => {
      const blob = blobs[encodeCall++];

      if (blob === null || blob === undefined) {
        callback(null);
        return;
      }

      callback({ size: blob.size, type: blob.type ?? type } as Blob);
    }),
  };

  vi.stubGlobal("createImageBitmap", async () => ({
    width: options.width ?? 800,
    height: options.height ?? 600,
    close,
  }));
  vi.stubGlobal("document", { createElement: () => canvas });
  vi.stubGlobal("FileReader", FakeFileReader);

  return { canvas, drawImage, close };
}

afterEach(() => {
  vi.unstubAllGlobals();
  readerResult = "data:image/webp;base64,AAAA";
  readerError = false;
});

describe("prepareBusinessImage", () => {
  it("rejects an unsupported image type before reading it", async () => {
    const createImageBitmap = vi.fn();
    vi.stubGlobal("createImageBitmap", createImageBitmap);

    await expect(prepareBusinessImage({ type: "image/gif" } as File)).rejects.toThrow(
      "image type is not supported",
    );
    expect(createImageBitmap).not.toHaveBeenCalled();
  });

  it("resizes to the 1920 px edge and returns a webp data URL", async () => {
    const { canvas, drawImage, close } = stubImage({ width: 3840, height: 2160 });

    const result = await prepareBusinessImage({ type: "image/png" } as File);

    expect(result).toEqual({
      uri: "data:image/webp;base64,AAAA",
      mimeType: "image/webp",
    });
    expect(canvas.width).toBe(1920);
    expect(canvas.height).toBe(1080);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1920, 1080);
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), "image/webp", 0.8);
    expect(close).toHaveBeenCalled();
  });

  it("re-encodes at a lower quality when the first blob exceeds 2 MiB", async () => {
    const { canvas } = stubImage({
      blobs: [
        { size: 2 * 1024 * 1024 + 1, type: "image/webp" },
        { size: 1_000, type: "image/webp" },
      ],
    });

    const result = await prepareBusinessImage({ type: "image/jpeg" } as File);

    expect(result.uri).toBe("data:image/webp;base64,AAAA");
    expect(canvas.toBlob).toHaveBeenCalledTimes(2);
    expect(canvas.toBlob).toHaveBeenLastCalledWith(expect.any(Function), "image/webp", 0.55);
  });

  it("falls back to webp when the encoded blob reports no type", async () => {
    stubImage({ blobs: [{ size: 100, type: "" }] });

    const result = await prepareBusinessImage({ type: "image/png" } as File);

    expect(result).toEqual({
      uri: "data:image/webp;base64,AAAA",
      mimeType: "image/webp",
    });
  });

  it("rejects when the image stays over 2 MiB after re-encoding", async () => {
    stubImage({
      blobs: [
        { size: 2 * 1024 * 1024 + 1, type: "image/webp" },
        { size: 2 * 1024 * 1024 + 1, type: "image/webp" },
      ],
    });

    await expect(prepareBusinessImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image is too large",
    );
  });
});

describe("pickBusinessImage", () => {
  it("resolves null without an input", async () => {
    await expect(pickBusinessImage(null)).resolves.toBeNull();
  });

  it("clicks the input, resets it and resolves the prepared selection", async () => {
    stubImage({ width: 2000, height: 1000 });
    const listeners = new Map<string, () => void>();

    const input = {
      files: [{ type: "image/png" } as File],
      value: "selected.png",
      addEventListener: (event: string, listener: () => void) => {
        listeners.set(event, listener);
      },
      removeEventListener: (event: string) => {
        listeners.delete(event);
      },
      click: () => {
        listeners.get("change")?.();
      },
    } as unknown as HTMLInputElement;

    const selection = await pickBusinessImage(input);

    expect(selection).toEqual({
      uri: "data:image/webp;base64,AAAA",
      mimeType: "image/webp",
    });
    expect(input.value).toBe("");
    expect(listeners.size).toBe(0);
  });

  it("resolves null when the change event carries no file", async () => {
    const listeners = new Map<string, () => void>();

    const input = {
      files: null,
      value: "selected.png",
      addEventListener: (event: string, listener: () => void) => {
        listeners.set(event, listener);
      },
      removeEventListener: (event: string) => {
        listeners.delete(event);
      },
      click: () => {
        listeners.get("change")?.();
      },
    } as unknown as HTMLInputElement;

    await expect(pickBusinessImage(input)).resolves.toBeNull();
    expect(input.value).toBe("");
  });

  it("resolves null when the picker dialog is cancelled", async () => {
    const listeners = new Map<string, () => void>();

    const input = {
      files: [],
      value: "selected.png",
      addEventListener: (event: string, listener: () => void) => {
        listeners.set(event, listener);
      },
      removeEventListener: (event: string) => {
        listeners.delete(event);
      },
      click: () => {
        listeners.get("cancel")?.();
      },
    } as unknown as HTMLInputElement;

    await expect(pickBusinessImage(input)).resolves.toBeNull();
    expect(listeners.size).toBe(0);
  });
});
