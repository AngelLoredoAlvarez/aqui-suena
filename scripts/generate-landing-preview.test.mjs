import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import {
  cleanupLandingPreview,
  generateLandingPreview,
  LANDING_PREVIEW_MAX_SOURCE_BYTES,
  landingPreviewApiUrl,
  previewGenerationEnabled,
  selectFirstAd,
} from "./generate-landing-preview.mjs";

const workDirs = [];

function scratchDir() {
  const dir = mkdtempSync(path.join(tmpdir(), "landing-preview-test-"));
  workDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (workDirs.length > 0) {
    rmSync(workDirs.pop(), { recursive: true, force: true });
  }
});

const ENV = {
  STATIC_EXPORT: "1",
  NEXT_PUBLIC_API_BASE_URL: "https://api.example.com",
};

const AD = {
  imageUrl: "https://api.example.com/flyer.jpg",
  alt: "Flyer de Casa Rosa",
};

function carouselFetch(overrides = {}) {
  const calls = [];

  const fetchImpl = async (url) => {
    calls.push(url);

    if (url.endsWith("/trpc/ads.carousel")) {
      if (overrides.carousel) return overrides.carousel(url);
      return { ok: true, json: async () => ({ result: { data: [AD] } }) };
    }

    if (overrides.image) return overrides.image(url);
    return { ok: true, arrayBuffer: async () => Buffer.from("image-bytes") };
  };

  fetchImpl.calls = calls;

  return fetchImpl;
}

function writingFfmpeg(formats = ["webp", "jpg"], failFormats = []) {
  const calls = [];

  const runFfmpeg = async (_input, outputPath, format) => {
    calls.push(format);

    if (failFormats.includes(format)) {
      throw new Error("ffmpeg failed");
    }

    if (!formats.includes(format)) {
      throw new Error(`unexpected format ${format}`);
    }

    writeFileSync(outputPath, "preview-bytes");
  };

  runFfmpeg.calls = calls;

  return runFfmpeg;
}

describe("landingPreviewApiUrl", () => {
  it("builds the carousel URL for an absolute HTTP base", () => {
    assert.equal(
      landingPreviewApiUrl("https://api.example.com/"),
      "https://api.example.com/trpc/ads.carousel",
    );
    assert.equal(landingPreviewApiUrl(undefined), null);
    assert.equal(landingPreviewApiUrl("/relative"), null);
  });
});

describe("previewGenerationEnabled", () => {
  it("requires a static export and an absolute API base", () => {
    assert.equal(previewGenerationEnabled(ENV), true);
    assert.equal(previewGenerationEnabled({ ...ENV, STATIC_EXPORT: "0" }), false);
    assert.equal(
      previewGenerationEnabled({ ...ENV, NEXT_PUBLIC_API_BASE_URL: "/relative" }),
      false,
    );
  });
});

describe("selectFirstAd", () => {
  it("returns the first ad of the carousel payload", () => {
    assert.deepEqual(selectFirstAd({ result: { data: [AD] } }), AD);
  });

  it("rejects payloads without a valid first ad", () => {
    assert.equal(selectFirstAd(null), null);
    assert.equal(selectFirstAd({ result: { data: [] } }), null);
    assert.equal(selectFirstAd({ result: { data: [{ imageUrl: "", alt: "x" }] } }), null);
    assert.equal(selectFirstAd({ result: { data: [{ imageUrl: "x" }] } }), null);
  });
});

describe("generateLandingPreview", () => {
  it("skips when the build is not a configured static export", async () => {
    const fetchImpl = carouselFetch();

    const result = await generateLandingPreview({
      env: { STATIC_EXPORT: "0" },
      fetchImpl,
    });

    assert.equal(result.status, "skipped");
    assert.equal(fetchImpl.calls.length, 0);
  });

  it("writes the webp preview and manifest on success", async () => {
    const dir = scratchDir();
    const publicDir = path.join(dir, "public");
    const manifestPath = path.join(dir, "app", ".landing-preview.json");
    const fetchImpl = carouselFetch();
    const runFfmpeg = writingFfmpeg();

    const result = await generateLandingPreview({
      env: ENV,
      publicDir,
      manifestPath,
      fetchImpl,
      runFfmpeg,
    });

    assert.deepEqual(result, {
      status: "generated",
      imageUrl: "/landing-preview.webp",
      alt: AD.alt,
    });
    assert.deepEqual(runFfmpeg.calls, ["webp"]);
    assert.deepEqual(fetchImpl.calls, ["https://api.example.com/trpc/ads.carousel", AD.imageUrl]);
    assert.equal(existsSync(path.join(publicDir, "landing-preview.webp")), true);
    assert.deepEqual(JSON.parse(readFileSync(manifestPath, "utf8")), {
      imageUrl: "/landing-preview.webp",
      alt: AD.alt,
      ad: { ...AD, imageUrl: "/landing-preview.webp" },
    });
  });

  it("removes a previous jpeg when the webp succeeds", async () => {
    const dir = scratchDir();
    const publicDir = path.join(dir, "public");
    const manifestPath = path.join(dir, ".landing-preview.json");

    await generateLandingPreview({
      env: ENV,
      publicDir,
      manifestPath,
      fetchImpl: carouselFetch(),
      runFfmpeg: writingFfmpeg(),
    });
    writeFileSync(path.join(publicDir, "landing-preview.jpg"), "stale");

    const result = await generateLandingPreview({
      env: ENV,
      publicDir,
      manifestPath,
      fetchImpl: carouselFetch(),
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(result.status, "generated");
    assert.equal(existsSync(path.join(publicDir, "landing-preview.jpg")), false);
  });

  it("falls back to jpeg when webp encoding fails", async () => {
    const dir = scratchDir();
    const publicDir = path.join(dir, "public");
    const manifestPath = path.join(dir, ".landing-preview.json");
    const runFfmpeg = writingFfmpeg(["webp", "jpg"], ["webp"]);

    const result = await generateLandingPreview({
      env: ENV,
      publicDir,
      manifestPath,
      fetchImpl: carouselFetch(),
      runFfmpeg,
    });

    assert.deepEqual(result, {
      status: "generated",
      imageUrl: "/landing-preview.jpg",
      alt: AD.alt,
    });
    assert.deepEqual(runFfmpeg.calls, ["webp", "jpg"]);
    assert.equal(existsSync(path.join(publicDir, "landing-preview.jpg")), true);
    assert.equal(existsSync(path.join(publicDir, "landing-preview.webp")), false);
  });

  it("skips when the carousel request is not ok", async () => {
    const dir = scratchDir();

    const result = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: carouselFetch({ carousel: async () => ({ ok: false }) }),
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(result.status, "skipped");
    assert.equal(existsSync(path.join(dir, ".landing-preview.json")), false);
  });

  it("skips when the image download is not ok or oversized", async () => {
    const dir = scratchDir();

    const skipped = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: carouselFetch({ image: async () => ({ ok: false }) }),
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(skipped.status, "skipped");

    const oversized = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: carouselFetch({
        image: async () => ({
          ok: true,
          arrayBuffer: async () => Buffer.alloc(LANDING_PREVIEW_MAX_SOURCE_BYTES + 1),
        }),
      }),
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(oversized.status, "skipped");
  });

  it("skips when the carousel payload is invalid or the request throws", async () => {
    const dir = scratchDir();

    const invalid = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: carouselFetch({ carousel: async () => ({ ok: true, json: async () => ({}) }) }),
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(invalid.status, "skipped");

    const offline = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: async () => {
        throw new Error("offline");
      },
      runFfmpeg: writingFfmpeg(),
    });

    assert.equal(offline.status, "skipped");
  });

  it("skips when both encoders fail", async () => {
    const dir = scratchDir();

    const result = await generateLandingPreview({
      env: ENV,
      publicDir: path.join(dir, "public"),
      manifestPath: path.join(dir, ".landing-preview.json"),
      fetchImpl: carouselFetch(),
      runFfmpeg: writingFfmpeg(["webp", "jpg"], ["webp", "jpg"]),
    });

    assert.equal(result.status, "skipped");
    assert.equal(existsSync(path.join(dir, ".landing-preview.json")), false);
  });
});

describe("cleanupLandingPreview", () => {
  it("removes the generated preview images and manifest", async () => {
    const dir = scratchDir();
    const publicDir = path.join(dir, "public");
    const manifestPath = path.join(dir, ".landing-preview.json");

    await generateLandingPreview({
      env: ENV,
      publicDir,
      manifestPath,
      fetchImpl: carouselFetch(),
      runFfmpeg: writingFfmpeg(),
    });
    writeFileSync(path.join(publicDir, "landing-preview.jpg"), "jpeg");

    const removed = cleanupLandingPreview({ publicDir, manifestPath });

    assert.deepEqual(removed.sort(), [
      ".landing-preview.json",
      "landing-preview.jpg",
      "landing-preview.webp",
    ]);
    assert.equal(existsSync(manifestPath), false);
    assert.equal(existsSync(path.join(publicDir, "landing-preview.webp")), false);
  });
});
