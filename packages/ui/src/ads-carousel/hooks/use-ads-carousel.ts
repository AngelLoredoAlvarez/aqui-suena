import { fetchAdsCarousel, parseAdsCarousel, resolveApiBaseUrl } from "@aqui-suena/api/client";
import type { AdsCarouselItem } from "@aqui-suena/ui/ads-carousel/components/ads-carousel";
import { takeEarlyAdsPayload } from "@aqui-suena/ui/ads-carousel/early-ads";
import { useQuery } from "@tanstack/react-query";

export type { AdsCarouselItem };

export function useAdsCarousel() {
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
  });
}
