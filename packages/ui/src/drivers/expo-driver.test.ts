// @vitest-environment jsdom

import {
  isDirectPlaybackUrl,
  streamProxyUrl,
  useExpoAudioDriver,
} from "@aqui-suena/ui/drivers/expo-driver";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type PlayBehavior = { kind: "resolve" } | { kind: "reject"; error: unknown };

const audioBehavior: { current: PlayBehavior } = { current: { kind: "resolve" } };
const playedUrls: string[] = [];
const pauseTargets: FakeAudio[] = [];

class FakeAudio {
  src = "";
  attributes: Record<string, string> = {};
  paused = false;

  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }

  play(): Promise<void> {
    playedUrls.push(this.src);
    const behavior = audioBehavior.current;
    if (behavior.kind === "reject") {
      return Promise.reject(behavior.error);
    }
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
    pauseTargets.push(this);
  }
}

describe("isDirectPlaybackUrl", () => {
  it("plays same-origin paths and the configured fixture base directly", () => {
    expect(isDirectPlaybackUrl("/test-streams/aqui-suena-pop.m4a", "")).toBe(true);
    expect(
      isDirectPlaybackUrl(
        "https://aqui-suena-staging.17labs.workers.dev/test-streams/aqui-suena-pop.m4a",
        "https://aqui-suena-staging.17labs.workers.dev/",
      ),
    ).toBe(true);
  });

  it("keeps remote radio mirrors on the stream proxy", () => {
    expect(isDirectPlaybackUrl("https://ice1.example/live", "https://web.example")).toBe(false);
    expect(
      isDirectPlaybackUrl(
        "https://web.example/test-streams/aqui-suena-pop.m4a",
        "https://web.example",
      ),
    ).toBe(true);
  });
});

describe("streamProxyUrl", () => {
  const remote = "https://ice1.example/live";

  it("builds the proxy url against a configured api base", () => {
    expect(streamProxyUrl(remote, "http://localhost:3001")).toBe(
      "http://localhost:3001/stream?url=https%3A%2F%2Fice1.example%2Flive",
    );
  });

  it("tolerates a trailing slash in the api base", () => {
    expect(streamProxyUrl(remote, "https://api.example/")).toBe(
      "https://api.example/stream?url=https%3A%2F%2Fice1.example%2Flive",
    );
  });

  it("falls back to the same-origin proxy without a configured base", () => {
    expect(streamProxyUrl(remote, "")).toBe("/api/stream?url=https%3A%2F%2Fice1.example%2Flive");
  });
});

describe("useExpoAudioDriver (web)", () => {
  beforeEach(() => {
    vi.stubGlobal("Audio", FakeAudio);
    playedUrls.length = 0;
    pauseTargets.length = 0;
    audioBehavior.current = { kind: "resolve" };
  });

  it("plays the url through the same-origin proxy", async () => {
    const { result } = renderHook(() => useExpoAudioDriver());

    await act(async () => {
      await result.current.play("https://ice1.example/live");
    });

    expect(playedUrls).toEqual(["/api/stream?url=https%3A%2F%2Fice1.example%2Flive"]);
  });

  it("plays same origin paths directly without the proxy", async () => {
    const { result } = renderHook(() => useExpoAudioDriver());

    await act(async () => {
      await result.current.play("/test-streams/aqui-suena-pop.m4a");
    });

    expect(playedUrls).toEqual(["/test-streams/aqui-suena-pop.m4a"]);
  });

  it("surfaces autoplay blocks as NotAllowedError failures", async () => {
    audioBehavior.current = { kind: "reject", error: { name: "NotAllowedError" } };
    const { result } = renderHook(() => useExpoAudioDriver());

    let failure: unknown;
    await act(async () => {
      await result.current.play("https://ice1.example/live").catch((error: unknown) => {
        failure = error;
      });
    });

    expect(failure).toEqual({ name: "NotAllowedError" });
  });

  it("surfaces unloadable sources as code 4", async () => {
    audioBehavior.current = { kind: "reject", error: { name: "NotSupportedError" } };
    const { result } = renderHook(() => useExpoAudioDriver());

    let failure: unknown;
    await act(async () => {
      await result.current.play("https://ice1.example/live").catch((error: unknown) => {
        failure = error;
      });
    });

    expect(failure).toEqual({ code: 4 });
  });

  it("pauses the element after play()", async () => {
    const { result } = renderHook(() => useExpoAudioDriver());

    await act(async () => {
      await result.current.play("https://ice1.example/live");
    });
    result.current.pause();

    expect(pauseTargets).toHaveLength(1);
    expect(pauseTargets[0]?.paused).toBe(true);
  });

  it("keeps the previous element playing until the next one starts", async () => {
    const { result } = renderHook(() => useExpoAudioDriver());

    await act(async () => {
      await result.current.play("/test-streams/aqui-suena-pop.m4a");
    });
    expect(pauseTargets).toHaveLength(0);

    await act(async () => {
      await result.current.play("/test-streams/aqui-suena-night.m4a");
    });

    expect(pauseTargets).toHaveLength(1);
    expect(pauseTargets[0]?.src).toBe("/test-streams/aqui-suena-pop.m4a");
    expect(playedUrls).toEqual([
      "/test-streams/aqui-suena-pop.m4a",
      "/test-streams/aqui-suena-night.m4a",
    ]);
  });
});
