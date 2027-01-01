import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  fetchLandingPreviewAd,
  LANDING_PREVIEW_MANIFEST,
  landingPreviewUrl,
  readLandingPreviewManifest,
} from "@aqui-suena/web/app/landing-preview";
import { afterEach, describe, expect, it, vi } from "vitest";

const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function manifestDir(content?: string): string {
  const dir = mkdtempSync(join(tmpdir(), "landing-preview-manifest-"));

  dirs.push(dir);

  if (content !== undefined) {
    writeFileSync(join(dir, LANDING_PREVIEW_MANIFEST), content);
  }

  return dir;
}

const AD = {
  id: "biz-1",
  imageUrl: "https://api.example.com/flyer-a.jpg",
  alt: "Flyer de Casa Rosa",
  name: "Casa Rosa",
  category: "food",
  delivery: true,
  plan: "community",
  isOpen: true,
};

function jsonResponse(payload: unknown, ok = true): typeof fetch {
  return vi.fn(async () => ({
    ok,
    json: async () => payload,
  })) as unknown as typeof fetch;
}

describe("landingPreviewUrl", () => {
  it("builds the carousel URL for an absolute HTTP base", () => {
    expect(landingPreviewUrl("https://api.example.com")).toBe(
      "https://api.example.com/trpc/ads.carousel",
    );
    expect(landingPreviewUrl("http://localhost:3001/")).toBe(
      "http://localhost:3001/trpc/ads.carousel",
    );
  });

  it("returns null without an absolute HTTP base", () => {
    expect(landingPreviewUrl(undefined)).toBeNull();
    expect(landingPreviewUrl("")).toBeNull();
    expect(landingPreviewUrl("/relative")).toBeNull();
    expect(landingPreviewUrl("ftp://api.example.com")).toBeNull();
  });
});

describe("readLandingPreviewManifest", () => {
  it("reads a generated preview manifest", () => {
    const dir = manifestDir(
      JSON.stringify({ imageUrl: "/landing-preview.webp", alt: "Flyer de Casa Rosa" }),
    );

    expect(readLandingPreviewManifest(dir)).toEqual({
      imageUrl: "/landing-preview.webp",
      alt: "Flyer de Casa Rosa",
    });
  });

  it("parses a valid initial ad from the manifest", () => {
    const dir = manifestDir(
      JSON.stringify({
        imageUrl: "/landing-preview.webp",
        alt: AD.alt,
        ad: { ...AD, imageUrl: "/landing-preview.webp" },
      }),
    );

    expect(readLandingPreviewManifest(dir)).toEqual({
      imageUrl: "/landing-preview.webp",
      alt: AD.alt,
      initialAds: [{ ...AD, imageUrl: "/landing-preview.webp" }],
    });
  });

  it("keeps the preview when the manifest ad is invalid", () => {
    const dir = manifestDir(
      JSON.stringify({
        imageUrl: "/landing-preview.webp",
        alt: "Flyer de Casa Rosa",
        ad: { id: "broken" },
      }),
    );

    expect(readLandingPreviewManifest(dir)).toEqual({
      imageUrl: "/landing-preview.webp",
      alt: "Flyer de Casa Rosa",
    });
  });

  it("returns null without a manifest, with invalid JSON or an invalid shape", () => {
    expect(readLandingPreviewManifest(manifestDir())).toBeNull();
    expect(readLandingPreviewManifest(manifestDir("{broken"))).toBeNull();
    expect(readLandingPreviewManifest(manifestDir("null"))).toBeNull();
    expect(readLandingPreviewManifest(manifestDir(JSON.stringify({ alt: "x" })))).toBeNull();
    expect(
      readLandingPreviewManifest(manifestDir(JSON.stringify({ imageUrl: "", alt: "x" }))),
    ).toBeNull();
  });
});

describe("fetchLandingPreviewAd", () => {
  it("returns the first ad of a valid carousel payload", async () => {
    const fetchImpl = jsonResponse({ result: { data: [AD, { ...AD, id: "biz-2" }] } });

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toEqual({
      imageUrl: AD.imageUrl,
      alt: AD.alt,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.example.com/trpc/ads.carousel",
      expect.objectContaining({ headers: { accept: "application/json" } }),
    );
  });

  it("returns null without a base URL and never fetches", async () => {
    const fetchImpl = jsonResponse({ result: { data: [AD] } });

    await expect(fetchLandingPreviewAd(undefined, fetchImpl)).resolves.toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns null on a non-ok response", async () => {
    const fetchImpl = jsonResponse({ result: { data: [AD] } }, false);

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toBeNull();
  });

  it("returns null when the payload has no result", async () => {
    const fetchImpl = jsonResponse({});

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toBeNull();
  });

  it("returns null when the carousel is empty", async () => {
    const fetchImpl = jsonResponse({ result: { data: [] } });

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toBeNull();
  });

  it("returns null when the payload is invalid", async () => {
    const fetchImpl = jsonResponse({ result: { data: [{ id: "broken" }] } });

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toBeNull();
  });

  it("returns null when the request fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;

    await expect(fetchLandingPreviewAd("https://api.example.com", fetchImpl)).resolves.toBeNull();
  });
});
