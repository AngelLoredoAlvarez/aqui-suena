import type { AudioDriver } from "@aqui-suena/player";
import { toWebFailure } from "@aqui-suena/ui/drivers/internal/media-failure";
import { apiBaseUrl, streamBaseUrl } from "@aqui-suena/ui/drivers/stream-base-url";
import { useMemo, useRef } from "react";

// Remote mirror hosts answer 403 to browser Referer headers, so remote URLs play
// through the API server's /stream proxy. Same-origin and configured fixture
// base URLs play directly; packaged desktop has no backend for a relative proxy.
export function isDirectPlaybackUrl(url: string, baseUrl: string = streamBaseUrl): boolean {
  if (url.startsWith("/")) {
    return true;
  }

  const base = baseUrl.replace(/\/+$/, "");

  return base !== "" && url.startsWith(`${base}/`);
}

export function streamProxyUrl(url: string, baseUrl: string = apiBaseUrl): string {
  const encoded = encodeURIComponent(url);
  if (!baseUrl) {
    return `/api/stream?url=${encoded}`;
  }
  return `${baseUrl.replace(/\/+$/, "")}/stream?url=${encoded}`;
}

export function useExpoAudioDriver(): AudioDriver {
  const elementRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef<number>(0);

  return useMemo<AudioDriver>(
    () => ({
      play: (url: string) => {
        const previous = elementRef.current;
        const element = new Audio();
        const token = ++playTokenRef.current;

        element.src = isDirectPlaybackUrl(url) ? url : streamProxyUrl(url);

        return element.play().then(
          () => {
            if (playTokenRef.current === token) {
              previous?.pause();
              elementRef.current = element;
            } else {
              element.pause();
            }
          },
          (error: unknown) => {
            throw toWebFailure(error);
          },
        );
      },
      pause: () => {
        elementRef.current?.pause();
      },
    }),
    [],
  );
}
