import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegStaticPath from "ffmpeg-static";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultPublicDir = path.join(repoRoot, "apps/web/public");
const defaultManifestPath = path.join(repoRoot, "apps/web/.landing-preview.json");
const ffmpegBinary = ffmpegStaticPath || "ffmpeg";

export const LANDING_PREVIEW_MAX_SOURCE_BYTES = 8 * 1024 * 1024;
export const LANDING_PREVIEW_WIDTH = 480;
export const LANDING_PREVIEW_MANIFEST = ".landing-preview.json";

export function landingPreviewApiUrl(baseUrl) {
  const base = baseUrl?.trim() ?? "";

  if (!/^https?:\/\//u.test(base)) {
    return null;
  }

  return `${base.replace(/\/+$/u, "")}/trpc/ads.carousel`;
}

export function previewGenerationEnabled(env) {
  return env.STATIC_EXPORT === "1" && landingPreviewApiUrl(env.NEXT_PUBLIC_API_BASE_URL) !== null;
}

export function selectFirstAd(payload) {
  const data =
    typeof payload === "object" && payload !== null && "result" in payload
      ? payload.result?.data
      : null;

  if (!Array.isArray(data)) {
    return null;
  }

  const first = data[0];

  if (
    typeof first !== "object" ||
    first === null ||
    typeof first.imageUrl !== "string" ||
    first.imageUrl.trim().length === 0 ||
    typeof first.alt !== "string"
  ) {
    return null;
  }

  return first;
}

function scaleFilter() {
  return `scale='min(${LANDING_PREVIEW_WIDTH},iw)':-2`;
}

function runFfmpegDefault(inputPath, outputPath, format) {
  const codecArgs = format === "webp" ? ["-c:v", "libwebp", "-quality", "72"] : ["-q:v", "5"];
  const args = [
    "-v",
    "error",
    "-y",
    "-i",
    inputPath,
    "-vf",
    scaleFilter(),
    ...codecArgs,
    outputPath,
  ];

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegBinary, args, { stdio: "inherit" });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

async function fetchJson(url, fetchImpl, timeoutMs) {
  const response = await fetchImpl(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

export async function generateLandingPreview({
  env = process.env,
  publicDir = defaultPublicDir,
  manifestPath = defaultManifestPath,
  fetchImpl = fetch,
  runFfmpeg = runFfmpegDefault,
  timeoutMs = 5000,
} = {}) {
  if (!previewGenerationEnabled(env)) {
    return { status: "skipped" };
  }

  const apiUrl = landingPreviewApiUrl(env.NEXT_PUBLIC_API_BASE_URL);
  let workDir = null;

  try {
    const payload = await fetchJson(apiUrl, fetchImpl, timeoutMs);
    const ad = selectFirstAd(payload);

    if (ad === null) {
      return { status: "skipped" };
    }

    const imageResponse = await fetchImpl(ad.imageUrl, {
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!imageResponse.ok) {
      return { status: "skipped" };
    }

    const source = Buffer.from(await imageResponse.arrayBuffer());

    if (source.length === 0 || source.length > LANDING_PREVIEW_MAX_SOURCE_BYTES) {
      return { status: "skipped" };
    }

    workDir = mkdtempSync(path.join(tmpdir(), "landing-preview-"));
    const inputPath = path.join(workDir, "source");
    writeFileSync(inputPath, source);

    let outputFile = "landing-preview.webp";
    let outputPath = path.join(workDir, outputFile);

    try {
      await runFfmpeg(inputPath, outputPath, "webp");
    } catch {
      outputFile = "landing-preview.jpg";
      outputPath = path.join(workDir, outputFile);
      rmSync(outputPath, { force: true });
      await runFfmpeg(inputPath, outputPath, "jpg");
    }

    if (!existsSync(outputPath)) {
      return { status: "skipped" };
    }

    mkdirSync(publicDir, { recursive: true });
    rmSync(path.join(publicDir, "landing-preview.webp"), { force: true });
    rmSync(path.join(publicDir, "landing-preview.jpg"), { force: true });

    writeFileSync(path.join(publicDir, outputFile), readFileSync(outputPath));

    const preview = { imageUrl: `/${outputFile}`, alt: ad.alt };
    const initialAd = { ...ad, imageUrl: preview.imageUrl };
    mkdirSync(path.dirname(manifestPath), { recursive: true });
    writeFileSync(manifestPath, `${JSON.stringify({ ...preview, ad: initialAd })}\n`);

    return { status: "generated", ...preview };
  } catch (error) {
    console.error(
      `landing preview generation failed: ${error instanceof Error ? error.message : String(error)}`,
    );

    return { status: "skipped" };
  } finally {
    if (workDir !== null) {
      rmSync(workDir, { recursive: true, force: true });
    }
  }
}

export function cleanupLandingPreview({
  publicDir = defaultPublicDir,
  manifestPath = defaultManifestPath,
} = {}) {
  const removed = [];

  for (const file of [
    path.join(publicDir, "landing-preview.webp"),
    path.join(publicDir, "landing-preview.jpg"),
    manifestPath,
  ]) {
    if (existsSync(file)) {
      rmSync(file, { force: true });
      removed.push(path.basename(file));
    }
  }

  return removed;
}

function isInvokedDirectly() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isInvokedDirectly()) {
  if (process.argv.includes("--clean")) {
    cleanupLandingPreview();
  } else {
    const result = await generateLandingPreview();
    if (result.status === "generated") {
      console.log(`landing preview generated: ${result.imageUrl}`);
    }
  }
}
