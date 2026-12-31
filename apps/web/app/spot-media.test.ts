import { pickSpotAudio } from "@aqui-suena/web/app/spot-media";
import { afterEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
  static durationValue = 24;
  static fail = false;

  duration = FakeAudio.durationValue;
  preload = "";
  listeners = new Map<string, (() => void)[]>();
  private source = "";

  get src(): string {
    return this.source;
  }

  set src(value: string) {
    this.source = value;

    if (value.length > 0) {
      queueMicrotask(() => {
        const event = FakeAudio.fail ? "error" : "loadedmetadata";

        for (const listener of this.listeners.get(event) ?? []) {
          listener();
        }
      });
    }
  }

  addEventListener(event: string, listener: () => void): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  removeEventListener(event: string, listener: () => void): void {
    this.listeners.set(
      event,
      (this.listeners.get(event) ?? []).filter((candidate) => candidate !== listener),
    );
  }
}

function fakeInput(file: File | null, mode: "change" | "cancel" = "change") {
  const listeners = new Map<string, (() => void)[]>();

  const emit = (event: string): void => {
    for (const listener of listeners.get(event) ?? []) {
      listener();
    }
  };

  return {
    files: file === null ? [] : [file],
    value: "",
    addEventListener(event: string, listener: () => void) {
      listeners.set(event, [...(listeners.get(event) ?? []), listener]);
    },
    removeEventListener(event: string, listener: () => void) {
      listeners.set(
        event,
        (listeners.get(event) ?? []).filter((candidate) => candidate !== listener),
      );
    },
    click() {
      emit(mode);
    },
  };
}

const MP3_FILE = {
  name: "Spot desayunos.mp3",
  type: "audio/mpeg",
  size: 2048,
} as File;

afterEach(() => {
  FakeAudio.durationValue = 24;
  FakeAudio.fail = false;
  vi.unstubAllGlobals();
});

describe("pickSpotAudio", () => {
  it("returns a local spot selection with file metadata and duration", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal("URL", { createObjectURL: () => "blob:spot-1" });

    const input = fakeInput(MP3_FILE);

    const selection = await pickSpotAudio(input as unknown as HTMLInputElement);

    expect(selection).toEqual({
      uri: "blob:spot-1",
      fileName: "Spot desayunos.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 2048,
      durationSeconds: 24,
    });
  });

  it("resolves null when the input is missing or has no file", async () => {
    await expect(pickSpotAudio(null)).resolves.toBeNull();

    await expect(pickSpotAudio(fakeInput(null) as unknown as HTMLInputElement)).resolves.toBeNull();
  });

  it("resolves null when the picker is cancelled", async () => {
    await expect(
      pickSpotAudio(fakeInput(MP3_FILE, "cancel") as unknown as HTMLInputElement),
    ).resolves.toBeNull();
  });

  it("returns a selection without duration when audio metadata is unavailable", async () => {
    vi.stubGlobal("URL", { createObjectURL: () => "blob:no-audio" });

    const selection = await pickSpotAudio(fakeInput(MP3_FILE) as unknown as HTMLInputElement);

    expect(selection).toMatchObject({
      uri: "blob:no-audio",
      durationSeconds: null,
    });
  });

  it("returns a selection without duration when metadata loading fails or is non-finite", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal("URL", { createObjectURL: () => "blob:spot-error" });

    FakeAudio.fail = true;
    const failed = await pickSpotAudio(fakeInput(MP3_FILE) as unknown as HTMLInputElement);

    expect(failed?.durationSeconds).toBeNull();

    FakeAudio.fail = false;
    FakeAudio.durationValue = Number.POSITIVE_INFINITY;
    const nonFinite = await pickSpotAudio(fakeInput(MP3_FILE) as unknown as HTMLInputElement);

    expect(nonFinite?.durationSeconds).toBeNull();
  });
});
