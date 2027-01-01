import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type AdsCarouselItem, parseAdsCarousel } from "@aqui-suena/api/client/ads";

export type LandingPreviewAd = {
  readonly imageUrl: string;
  readonly alt: string;
};

export type LandingPreviewData = LandingPreviewAd & {
  readonly initialAds?: readonly AdsCarouselItem[];
};

export const LANDING_PREVIEW_TIMEOUT_MS = 1500;
export const LANDING_PREVIEW_MANIFEST = ".landing-preview.json";

export function readLandingPreviewManifest(directory = process.cwd()): LandingPreviewData | null {
  try {
    const parsed: unknown = JSON.parse(
      readFileSync(join(directory, LANDING_PREVIEW_MANIFEST), "utf8"),
    );

    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }

    const record = parsed as { imageUrl?: unknown; alt?: unknown; ad?: unknown };

    if (
      typeof record.imageUrl !== "string" ||
      record.imageUrl.length === 0 ||
      typeof record.alt !== "string"
    ) {
      return null;
    }

    const preview: LandingPreviewData = { imageUrl: record.imageUrl, alt: record.alt };

    if (record.ad !== undefined) {
      try {
        const [first] = parseAdsCarousel([record.ad]);

        if (first !== undefined) {
          return { ...preview, initialAds: [first] };
        }
      } catch {
        return preview;
      }
    }

    return preview;
  } catch {
    return null;
  }
}

export function landingPreviewUrl(baseUrl: string | undefined): string | null {
  const base = baseUrl?.trim() ?? "";

  if (!/^https?:\/\//u.test(base)) {
    return null;
  }

  return `${base.replace(/\/+$/u, "")}/trpc/ads.carousel`;
}

export async function fetchLandingPreviewAd(
  baseUrl: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<LandingPreviewAd | null> {
  const url = landingPreviewUrl(baseUrl);

  if (url === null) {
    return null;
  }

  try {
    const response = await fetchImpl(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(LANDING_PREVIEW_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json();

    const data =
      typeof payload === "object" && payload !== null && "result" in payload
        ? (payload.result as { data?: unknown } | undefined)?.data
        : null;

    const [first] = parseAdsCarousel(data);

    return first ? { imageUrl: first.imageUrl, alt: first.alt } : null;
  } catch {
    return null;
  }
}
