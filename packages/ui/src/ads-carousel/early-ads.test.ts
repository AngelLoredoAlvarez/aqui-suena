// @vitest-environment jsdom

import {
  EARLY_ADS_KEY,
  earlyAdsScript,
  takeEarlyAdsPayload,
} from "@aqui-suena/ui/ads-carousel/early-ads";
import { afterEach, describe, expect, it, vi } from "vitest";

type FakeImage = { fetchPriority: string; src: string };

function installImageSpy() {
  const images: FakeImage[] = [];

  class ImageSpy {
    fetchPriority = "";
    src = "";

    constructor() {
      images.push(this as unknown as FakeImage);
    }
  }

  vi.stubGlobal("Image", ImageSpy as unknown as typeof Image);

  return images;
}

function earlyPayload(data: unknown) {
  return { result: { data } };
}

function runScript(baseUrl: string) {
  new Function(earlyAdsScript(baseUrl))();
}

function stubViewport(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener: () => {}, removeEventListener: () => {} })),
  );
}

describe("earlyAdsScript", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    vi.unstubAllGlobals();
    delete (window as unknown as Record<string, unknown>)[EARLY_ADS_KEY];
  });

  it("does nothing outside the landing route", () => {
    window.history.replaceState(null, "", "/search");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    runScript("https://api.test");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect((window as unknown as Record<string, unknown>)[EARLY_ADS_KEY]).toBeUndefined();
  });

  it("starts the ads request before the app bundle runs", () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => earlyPayload([{ imageUrl: "https://img.test/first.jpg" }]),
    });
    vi.stubGlobal("fetch", fetchSpy);
    installImageSpy();

    runScript("https://api.test");

    expect(fetchSpy).toHaveBeenCalledWith("https://api.test/trpc/ads.carousel", {
      headers: { accept: "application/json" },
    });
  });

  it("prefetches the first flyer with high fetch priority on desktop viewports", async () => {
    const images = installImageSpy();
    stubViewport(true);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => earlyPayload([{ imageUrl: "https://img.test/first.jpg" }]),
      }),
    );

    runScript("https://api.test");
    await takeEarlyAdsPayload();

    expect(images.at(0)?.src).toBe("https://img.test/first.jpg");
    expect(images.at(0)?.fetchPriority).toBe("high");
  });

  it("keeps the carousel items available for the query without prefetching an empty response", async () => {
    const images = installImageSpy();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => earlyPayload([]) }),
    );

    runScript("https://api.test");
    const payload = await takeEarlyAdsPayload();

    expect(payload).toEqual([]);
    expect(images).toHaveLength(0);
  });

  it("ignores a failed request and leaves the query free to retry", async () => {
    const images = installImageSpy();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    runScript("https://api.test");
    const payload = takeEarlyAdsPayload();

    await expect(payload).rejects.toThrow("offline");
    expect(images).toHaveLength(0);
  });

  it("hands the payload to the query exactly once", async () => {
    installImageSpy();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => earlyPayload([{ imageUrl: "https://img.test/first.jpg" }]),
      }),
    );

    runScript("https://api.test");

    expect(takeEarlyAdsPayload()).not.toBeNull();
    expect(takeEarlyAdsPayload()).toBeNull();
  });

  it("does not preload the full-size flyer on mobile viewports", async () => {
    const images = installImageSpy();
    stubViewport(false);
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => earlyPayload([{ imageUrl: "https://img.test/first.jpg" }]),
    });
    vi.stubGlobal("fetch", fetchSpy);

    runScript("https://api.test");
    await Promise.resolve();
    await Promise.resolve();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(images).toHaveLength(0);
  });
});
