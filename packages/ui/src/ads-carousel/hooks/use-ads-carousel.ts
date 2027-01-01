import {
  type AdsCarouselItem,
  fetchAdsCarousel,
  parseAdsCarousel,
} from "@aqui-suena/api/client/ads";
import { resolveApiBaseUrl } from "@aqui-suena/api/client/core";
import { takeEarlyAdsPayload } from "@aqui-suena/ui/ads-carousel/early-ads";
import { useQuery } from "@tanstack/react-query";

export function useAdsCarousel(initialAds?: readonly AdsCarouselItem[]) {
  return useQuery({
    queryKey: ["ads-carousel"],
    queryFn: async () => {
      const early = takeEarlyAdsPayload();
      const earlyItems =
        early === null ? null : await early.then(parseAdsCarousel).catch(() => null);

      if (earlyItems !== null) {
        return earlyItems;
      }

      return fetchAdsCarousel(resolveApiBaseUrl());
    },
    initialData: initialAds === undefined || initialAds.length === 0 ? undefined : [...initialAds],
    staleTime: 60_000,
  });
}
