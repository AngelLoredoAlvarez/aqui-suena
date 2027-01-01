// @vitest-environment jsdom

import { useSpotAudioPreview } from "@aqui-suena/ui/spots/use-spot-audio-preview";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
  static instances: FakeAudio[] = [];
  static rejectPlay = false;
  src: string;
  paused = true;
  ended = false;
  listeners = new Map<string, (() => void)[]>();

  constructor(src?: string) {
    this.src = src ?? "";
    FakeAudio.instances.push(this);
  }

  addEventListener(event: string, listener: () => void): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  pause(): void {
    this.paused = true;
  }

  play(): Promise<void> {
    if (FakeAudio.rejectPlay) {
      return Promise.reject(new Error("blocked"));
    }

    this.paused = false;
    return Promise.resolve();
  }

  emit(event: string): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener();
    }
  }
}

beforeEach(() => {
  FakeAudio.instances = [];
  FakeAudio.rejectPlay = false;
  vi.stubGlobal("Audio", FakeAudio);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSpotAudioPreview", () => {
  it("ignores toggles while there is no audio selected", () => {
    const { result } = renderHook(() => useSpotAudioPreview(null));

    act(() => {
      result.current.toggle();
    });

    expect(FakeAudio.instances).toHaveLength(0);
    expect(result.current.isPlaying).toBe(false);
  });

  it("plays the selected audio and pauses it on the next toggle", async () => {
    const { result } = renderHook(() => useSpotAudioPreview("blob:spot-1"));

    await act(async () => {
      result.current.toggle();
    });

    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0]?.src).toBe("blob:spot-1");
    expect(result.current.isPlaying).toBe(true);

    act(() => {
      result.current.toggle();
    });

    expect(FakeAudio.instances[0]?.paused).toBe(true);
    expect(result.current.isPlaying).toBe(false);
  });

  it("reuses the same audio element across toggles", async () => {
    const { result } = renderHook(() => useSpotAudioPreview("blob:spot-1"));

    await act(async () => {
      result.current.toggle();
    });
    act(() => {
      result.current.toggle();
    });
    await act(async () => {
      result.current.toggle();
    });

    expect(FakeAudio.instances).toHaveLength(1);
    expect(result.current.isPlaying).toBe(true);
  });

  it("resets playback when the preview ends", async () => {
    const { result } = renderHook(() => useSpotAudioPreview("blob:spot-1"));

    await act(async () => {
      result.current.toggle();
    });
    expect(result.current.isPlaying).toBe(true);

    act(() => {
      FakeAudio.instances[0]?.emit("ended");
    });

    expect(result.current.isPlaying).toBe(false);
  });

  it("stays stopped when the browser blocks playback", async () => {
    FakeAudio.rejectPlay = true;
    const { result } = renderHook(() => useSpotAudioPreview("blob:spot-1"));

    await act(async () => {
      result.current.toggle();
      await Promise.resolve();
    });

    expect(result.current.isPlaying).toBe(false);
  });

  it("pauses and clears the audio when the uri changes or the hook unmounts", async () => {
    const { result, rerender, unmount } = renderHook(
      ({ uri }: { uri: string | null }) => useSpotAudioPreview(uri),
      { initialProps: { uri: "blob:spot-1" } },
    );

    await act(async () => {
      result.current.toggle();
    });
    const first = FakeAudio.instances[0];

    expect(first?.paused).toBe(false);

    rerender({ uri: "blob:spot-2" });

    expect(first?.paused).toBe(true);
    expect(result.current.isPlaying).toBe(false);

    await act(async () => {
      result.current.toggle();
    });
    const second = FakeAudio.instances[1];

    expect(second?.src).toBe("blob:spot-2");

    unmount();

    expect(second?.paused).toBe(true);
  });
});
