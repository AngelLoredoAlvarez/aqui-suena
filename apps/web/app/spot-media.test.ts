import { pickSpotAudio } from "@aqui-suena/web/app/spot-media";
import { afterEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
  duration = 24;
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
        for (const listener of this.listeners.get("loadedmetadata") ?? []) {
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

function fakeInput(file: File | null) {
  const listeners = new Map<string, (() => void)[]>();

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
      for (const listener of listeners.get("change") ?? []) {
        listener();
      }
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pickSpotAudio", () => {
  it("returns a local spot selection with file metadata and duration", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal("URL", { createObjectURL: () => "blob:spot-1" });

    const input = fakeInput({
      name: "Spot desayunos.mp3",
      type: "audio/mpeg",
      size: 2048,
    } as File);

    const selection = await pickSpotAudio(input as unknown as HTMLInputElement);

    expect(selection).toEqual({
      uri: "blob:spot-1",
      fileName: "Spot desayunos.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 2048,
      durationSeconds: 24,
    });
  });

  it("resolves null when the input is missing", async () => {
    await expect(pickSpotAudio(null)).resolves.toBeNull();
  });
});
