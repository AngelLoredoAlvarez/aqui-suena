import { fitWithin, prepareSupportImage } from "@aqui-suena/web/app/support-image";
import { afterEach, describe, expect, it, vi } from "vitest";

let readerResult: unknown = "data:image/jpeg;base64,AAAA";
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

type BlobStub = { size: number } | null;

function stubImage(options: {
  blobs?: BlobStub[];
  context?: unknown;
  width?: number;
  height?: number;
}) {
  const drawImage = vi.fn();
  const close = vi.fn();
  const blobs = options.blobs ?? [{ size: 100 }];
  let encodeCall = 0;

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => (options.context === undefined ? { drawImage } : options.context)),
    toBlob: vi.fn((callback: (blob: Blob | null) => void) => {
      callback(blobs[encodeCall++] as Blob | null);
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
  readerResult = "data:image/jpeg;base64,AAAA";
  readerError = false;
});

describe("fitWithin", () => {
  it("keeps an image that is already small", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("scales the longest edge to the maximum", () => {
    expect(fitWithin(2048, 1024)).toEqual({ width: 1024, height: 512 });
    expect(fitWithin(1024, 2048)).toEqual({ width: 512, height: 1024 });
  });

  it("rounds and never returns zero", () => {
    expect(fitWithin(3000, 1)).toEqual({ width: 1024, height: 1 });
    expect(fitWithin(0, 0)).toEqual({ width: 1, height: 1 });
  });
});

describe("prepareSupportImage", () => {
  it("rejects an unsupported image type before reading it", async () => {
    const createImageBitmap = vi.fn();
    vi.stubGlobal("createImageBitmap", createImageBitmap);

    await expect(prepareSupportImage({ type: "image/gif" } as File)).rejects.toThrow(
      "image type is not supported",
    );
    expect(createImageBitmap).not.toHaveBeenCalled();
  });

  it("resizes the bitmap and returns a base64 jpeg", async () => {
    const { canvas, drawImage, close } = stubImage({
      width: 2048,
      height: 1024,
    });

    const result = await prepareSupportImage({ type: "image/png" } as File);

    expect(result).toEqual({ mime: "image/jpeg", data: "AAAA" });
    expect(canvas.width).toBe(1024);
    expect(canvas.height).toBe(512);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1024, 512);
    expect(close).toHaveBeenCalled();
  });

  it("re-encodes at a lower quality when the first blob is too large", async () => {
    const { canvas } = stubImage({
      blobs: [{ size: 2_000_001 }, { size: 1_000 }],
    });

    const result = await prepareSupportImage({ type: "image/webp" } as File);

    expect(result.data).toBe("AAAA");
    expect(canvas.toBlob).toHaveBeenCalledTimes(2);
    expect(canvas.toBlob).toHaveBeenLastCalledWith(expect.anything(), "image/jpeg", 0.55);
  });

  it("rejects when the image stays too large after re-encoding", async () => {
    stubImage({ blobs: [{ size: 2_000_001 }, { size: 2_000_001 }] });

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image is too large",
    );
  });

  it("rejects when the canvas has no 2d context", async () => {
    stubImage({ context: null });

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image encoding failed",
    );
  });

  it("rejects when the canvas cannot encode a blob", async () => {
    stubImage({ blobs: [null] });

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image encoding failed",
    );
  });

  it("rejects when the file reader returns a non-string result", async () => {
    readerResult = 42;
    stubImage({});

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image encoding failed",
    );
  });

  it("rejects when the file reader result has no data separator", async () => {
    readerResult = "data:image/jpeg;base64";
    stubImage({});

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image encoding failed",
    );
  });

  it("rejects when the file reader fails", async () => {
    readerError = true;
    stubImage({});

    await expect(prepareSupportImage({ type: "image/jpeg" } as File)).rejects.toThrow(
      "image read failed",
    );
  });
});
