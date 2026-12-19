import type { AdsCarouselItem } from "@aqui-suena/api/domain/ads/contract";
import { adsCarouselOutput } from "@aqui-suena/api/domain/ads/contract";
import type {
  BusinessDetailView,
  FlyerView,
  HourView,
  PhotoPageView,
  PhotoView,
  ProductPageView,
  ProductView,
  ServicePageView,
  ServiceView,
  WorkEntryPageView,
  WorkEntryView,
} from "@aqui-suena/api/domain/directory/contracts/detail";
import {
  businessDetailViewSchema,
  flyerViewSchema,
  hourViewSchema,
  idQueryInput,
  photoPageViewSchema,
  productPageViewSchema,
  productViewSchema,
  servicePageViewSchema,
  serviceViewSchema,
  workEntryPageViewSchema,
} from "@aqui-suena/api/domain/directory/contracts/detail";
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
import type {
  SupportChatInput,
  SupportChatResult,
  SupportLinkClickInput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import {
  supportChatInput,
  supportChatOutput,
  supportLinkClickInput,
  supportLinkClickOutput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
import {
  type SupportStatus,
  supportStatusOutput,
} from "@aqui-suena/api/domain/support/answer/support-status";
import type {
  SupportHistoryInput,
  SupportHistoryResult,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import {
  supportHistoryInput,
  supportHistoryOutput,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
import type { ContentReportInput } from "@aqui-suena/api/domain/support/reports/report-contract";
import {
  contentReportInput,
  contentReportOutput,
} from "@aqui-suena/api/domain/support/reports/report-contract";
import * as v from "valibot";

export { formatTime12h } from "@aqui-suena/api/domain/directory/contracts/listing";
export type { ListenerStatus } from "@aqui-suena/api/domain/radio/listener";
export { listenerStatusInput, listenerStatusOutput } from "@aqui-suena/api/domain/radio/listener";
export type { SupportStatus } from "@aqui-suena/api/domain/support/answer/support-status";

// Re-exported here so Next.js route handlers can use the proxy core through
// the client-safe entry: stream-proxy has zero imports (no @trpc/server in
// its graph), so this keeps the client entry server-free (see client.test.ts
// guard) while satisfying the client-never-imports-server-entry rule.
export { fetchProxiedStream } from "@aqui-suena/api/shared/stream-proxy";

let apiAccessToken: string | null = null;

export function setApiAccessToken(token: string | null): void {
  const normalized = token?.trim() ?? "";

  apiAccessToken = normalized.length > 0 ? normalized : null;
}

function apiAuthHeaders(): Record<string, string> {
  return apiAccessToken === null ? {} : { authorization: `Bearer ${apiAccessToken}` };
}

// Client-safe fetcher for TanStack Query: calls the tRPC endpoint over HTTP and
// validates the response with the shared schema, with no @trpc/server import
// anywhere in this module graph (see client.test.ts guard).
export async function getListenerStatus(
  stationId: string,
  baseUrl?: string,
): Promise<ListenerStatus> {
  const { stationId: validId } = v.parse(listenerStatusInput, { stationId });
  const base = baseUrl ?? resolveApiBaseUrl();

  return v.parse(
    listenerStatusOutput,
    await trpcQuery("listener.getStatus", { stationId: validId }, base),
  );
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

export async function fetchSupportStatus(baseUrl?: string): Promise<SupportStatus> {
  const base = baseUrl ?? resolveApiBaseUrl();

  return v.parse(supportStatusOutput, await trpcQuery("support.status", undefined, base));
}

export async function fetchBusinessSearch(
  input: BusinessSearchQuery,
  baseUrl?: string,
): Promise<BusinessSearchItem[]> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(businessSearchQuery, input);

  return v.parse(businessSearchOutput, await trpcQuery("search.businesses", parsed, base));
}

async function httpError(response: Response): Promise<Error> {
  const fallback = `HTTP ${response.status}`;

  try {
    const json = (await response.json()) as {
      error?: { json?: { message?: unknown }; message?: unknown };
    };

    const message = json?.error?.json?.message ?? json?.error?.message;

    return new Error(
      typeof message === "string" && message.length > 0 ? `${fallback}: ${message}` : fallback,
    );
  } catch {
    return new Error(fallback);
  }
}

async function trpcQuery(path: string, input: unknown, base: string): Promise<unknown> {
  const query = input === undefined ? "" : `?input=${encodeURIComponent(JSON.stringify(input))}`;

  const url = `${base}/trpc/${path}${query}`;

  const headers = apiAuthHeaders();

  const response =
    Object.keys(headers).length === 0 ? await fetch(url) : await fetch(url, { headers });

  if (!response.ok) {
    throw await httpError(response);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return json?.result?.data;
}

async function trpcMutation(path: string, input: unknown, base: string): Promise<unknown> {
  const response = await fetch(`${base}/trpc/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...apiAuthHeaders() },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await httpError(response);
  }

  const json = (await response.json()) as { result?: { data?: unknown } };

  return json?.result?.data;
}

export type BusinessDetailData = {
  readonly business: BusinessDetailView;
  readonly hours: readonly HourView[];
  readonly products: ProductPageView;
  readonly services: ServicePageView;
  readonly photos: PhotoPageView;
  readonly workEntries: WorkEntryPageView;
};

export async function fetchBusinessDetail(
  businessId: string,
  baseUrl?: string,
): Promise<BusinessDetailData> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const id = v.parse(idQueryInput, { id: businessId }).id;

  const [business, hours, products, services, photos, workEntries] = await Promise.all([
    trpcQuery("businesses.getById", { id }, base),
    trpcQuery("hours.listByBusiness", { businessId: id }, base),
    trpcQuery("products.listByBusiness", { businessId: id, limit: 50, offset: 0 }, base),
    trpcQuery("services.listByBusiness", { businessId: id, limit: 50, offset: 0 }, base),
    trpcQuery("photos.listByBusiness", { businessId: id, limit: 100, offset: 0 }, base),
    trpcQuery("workEntries.listByBusiness", { businessId: id, limit: 50, offset: 0 }, base),
  ]);

  return {
    business: v.parse(businessDetailViewSchema, business),
    hours: v.parse(v.array(hourViewSchema), hours),
    products: v.parse(productPageViewSchema, products),
    services: v.parse(servicePageViewSchema, services),
    photos: v.parse(photoPageViewSchema, photos),
    workEntries: v.parse(workEntryPageViewSchema, workEntries),
  };
}

export type ProductDetailData = {
  readonly product: ProductView;
  readonly business: BusinessDetailView;
  readonly photos: readonly PhotoView[];
};

export type { ServiceView };

export async function fetchProductDetail(
  productId: string,
  baseUrl?: string,
): Promise<ProductDetailData> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const id = v.parse(idQueryInput, { id: productId }).id;
  const product = v.parse(productViewSchema, await trpcQuery("products.getById", { id }, base));

  const [business, photos] = await Promise.all([
    trpcQuery("businesses.getById", { id: product.businessId }, base),
    trpcQuery(
      "photos.listByBusiness",
      { businessId: product.businessId, limit: 50, offset: 0 },
      base,
    ),
  ]);

  return {
    product,
    business: v.parse(businessDetailViewSchema, business),
    photos: v.parse(photoPageViewSchema, photos).items,
  };
}

export type ServiceDetailData = {
  readonly service: ServiceView;
  readonly business: BusinessDetailView;
  readonly photos: readonly PhotoView[];
  readonly workEntries: readonly WorkEntryView[];
};

export async function fetchServiceDetail(
  serviceId: string,
  baseUrl?: string,
): Promise<ServiceDetailData> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const id = v.parse(idQueryInput, { id: serviceId }).id;
  const service = v.parse(serviceViewSchema, await trpcQuery("services.getById", { id }, base));

  const [business, photos, workEntries] = await Promise.all([
    trpcQuery("businesses.getById", { id: service.businessId }, base),
    trpcQuery(
      "photos.listByBusiness",
      { businessId: service.businessId, limit: 100, offset: 0 },
      base,
    ),
    trpcQuery(
      "workEntries.listByBusiness",
      { businessId: service.businessId, limit: 50, offset: 0 },
      base,
    ),
  ]);

  return {
    service,
    business: v.parse(businessDetailViewSchema, business),
    photos: v.parse(photoPageViewSchema, photos).items,
    workEntries: v.parse(workEntryPageViewSchema, workEntries).items,
  };
}

export async function fetchFlyer(flyerId: string, baseUrl?: string): Promise<FlyerView> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const id = v.parse(idQueryInput, { id: flyerId }).id;

  return v.parse(flyerViewSchema, await trpcQuery("flyers.getById", { id }, base));
}

export async function sendSupportChat(
  input: SupportChatInput,
  baseUrl?: string,
): Promise<SupportChatResult> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportChatInput, input);

  return v.parse(supportChatOutput, await trpcMutation("support.chat", parsed, base));
}

export async function submitContentReport(
  input: ContentReportInput,
  baseUrl?: string,
): Promise<{ recorded: boolean; id: string }> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(contentReportInput, input);

  return v.parse(contentReportOutput, await trpcMutation("support.reportContent", parsed, base));
}

export async function recordSupportLinkClick(
  input: SupportLinkClickInput,
  baseUrl?: string,
): Promise<{ recorded: boolean }> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportLinkClickInput, input);

  return v.parse(
    supportLinkClickOutput,
    await trpcMutation("support.recordLinkClick", parsed, base),
  );
}

export async function fetchSupportHistory(
  input: SupportHistoryInput,
  baseUrl?: string,
): Promise<SupportHistoryResult> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(supportHistoryInput, input);

  return v.parse(supportHistoryOutput, await trpcMutation("support.history", parsed, base));
}

export type {
  AdsCarouselHour,
  AdsCarouselItem,
} from "@aqui-suena/api/domain/ads/contract";
export type {
  BusinessDetailView,
  FlyerView,
  HourView,
  PhotoView,
  ProductView,
  WorkEntryView,
} from "@aqui-suena/api/domain/directory/contracts/detail";
export type {
  BusinessSearchItem,
  BusinessSearchQuery,
} from "@aqui-suena/api/domain/directory/contracts/search";
export type {
  SupportChatResult,
  SupportLinkClickInput,
} from "@aqui-suena/api/domain/support/answer/support-chat-contract";
export type { SupportSuggestion } from "@aqui-suena/api/domain/support/answer/support-suggestions";
export type {
  SupportHistoryInput,
  SupportHistoryResult,
} from "@aqui-suena/api/domain/support/conversation/support-history-contract";
export type { ContentReportInput } from "@aqui-suena/api/domain/support/reports/report-contract";
