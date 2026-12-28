import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import type { AdsCarouselHour, AdsCarouselItem } from "@aqui-suena/api/domain/ads/contract";
import { adsCarouselOutput } from "@aqui-suena/api/domain/ads/contract";
import * as v from "valibot";

export type { AdsCarouselHour, AdsCarouselItem };

export function parseAdsCarousel(data: unknown): AdsCarouselItem[] {
  return v.parse(adsCarouselOutput, data);
}

// Client-safe fetcher for the ads carousel. Calls the tRPC endpoint and
// validates the response with the shared valibot schema. Throws on HTTP,
// network, or schema errors so the caller (TanStack Query) can retry/show
// an error state. No seed fallback: the endpoint is the source of truth.
export async function fetchAdsCarousel(baseUrl?: string): Promise<AdsCarouselItem[]> {
  const base = baseUrl ?? resolveApiBaseUrl();

  return parseAdsCarousel(await trpcQuery("ads.carousel", undefined, base));
}
