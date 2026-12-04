import type { AdsCarouselItem } from "@aqui-suena/api/domain/ads/contract";
import { adsCarouselOutput } from "@aqui-suena/api/domain/ads/contract";
import type {
  BusinessSearchItem,
  BusinessSearchQuery,
} from "@aqui-suena/api/domain/directory/contracts/search";
import {
  businessSearchOutput,
  businessSearchQuery,
} from "@aqui-suena/api/domain/directory/contracts/search";
import type { ListenerStatus } from "@aqui-suena/api/domain/radio/listener";
import { listenerStatusInput, listenerStatusOutput } from "@aqui-suena/api/domain/radio/listener";
import {
  type SupportStatus,
  supportStatusOutput,
} from "@aqui-suena/api/domain/support/answer/support-status";
import * as v from "valibot";

export type { ListenerStatus } from "@aqui-suena/api/domain/radio/listener";
export { listenerStatusInput, listenerStatusOutput } from "@aqui-suena/api/domain/radio/listener";
export type { SupportStatus } from "@aqui-suena/api/domain/support/answer/support-status";

// Re-exported here so Next.js route handlers can use the proxy core through
// the client-safe entry: stream-proxy has zero imports (no @trpc/server in
// its graph), so this keeps the client entry server-free (see client.test.ts
// guard) while satisfying the client-never-imports-server-entry rule.
export { fetchProxiedStream } from "@aqui-suena/api/shared/stream-proxy";

// Client-safe fetcher for TanStack Query: calls the tRPC endpoint over HTTP and
// validates the response with the shared schema, with no @trpc/server import
// anywhere in this module graph (see client.test.ts guard).
export async function getListenerStatus(
  stationId: string,
  baseUrl?: string,
): Promise<ListenerStatus> {
  const { stationId: validId } = v.parse(listenerStatusInput, { stationId });
  const base = baseUrl ?? resolveApiBaseUrl();
  const input = encodeURIComponent(JSON.stringify({ stationId: validId }));
  const response = await fetch(`${base}/trpc/listener.getStatus?input=${input}`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return v.parse(listenerStatusOutput, json?.result?.data);
}

// BASE_URL is the documented name for every client; the legacy *_API_URL names
// stay as fallbacks so existing deployments keep working.
export function resolveApiBaseUrl(): string {
  if (typeof process === "undefined" || !process.env) {
    return "";
  }

  const candidates = [
    process.env.NEXT_PUBLIC_API_BASE_URL,
    process.env.NEXT_PUBLIC_API_URL,
    process.env.EXPO_PUBLIC_API_BASE_URL,
    process.env.EXPO_PUBLIC_API_URL,
  ];

  for (const candidate of candidates) {
    if (candidate) return candidate;
  }

  return "";
}

// Client-safe fetcher for the ads carousel. Calls the tRPC endpoint and
// validates the response with the shared valibot schema. Throws on HTTP,
// network, or schema errors so the caller (TanStack Query) can retry/show
// an error state. No seed fallback: the endpoint is the source of truth.
export async function fetchAdsCarousel(baseUrl?: string): Promise<AdsCarouselItem[]> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const response = await fetch(`${base}/trpc/ads.carousel`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };
  const items = json?.result?.data;

  return v.parse(adsCarouselOutput, items);
}

export async function fetchSupportStatus(baseUrl?: string): Promise<SupportStatus> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const response = await fetch(`${base}/trpc/support.status`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return v.parse(supportStatusOutput, json?.result?.data);
}

export async function fetchBusinessSearch(
  input: BusinessSearchQuery,
  baseUrl?: string,
): Promise<BusinessSearchItem[]> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(businessSearchQuery, input);
  const encoded = encodeURIComponent(JSON.stringify(parsed));
  const response = await fetch(`${base}/trpc/search.businesses?input=${encoded}`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return v.parse(businessSearchOutput, json?.result?.data);
}

export type {
  AdsCarouselHour,
  AdsCarouselItem,
} from "@aqui-suena/api/domain/ads/contract";
export type {
  BusinessSearchItem,
  BusinessSearchQuery,
} from "@aqui-suena/api/domain/directory/contracts/search";
