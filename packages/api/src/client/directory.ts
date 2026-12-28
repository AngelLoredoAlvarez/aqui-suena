import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import type {
  BusinessDetailView,
  FlyerView,
  HourView,
  PhotoPageView,
  PhotoView,
  ProductPageView,
  ServicePageView,
  WorkEntryPageView,
} from "@aqui-suena/api/domain/directory/contracts/detail";
import {
  businessDetailViewSchema,
  flyerViewSchema,
  hourViewSchema,
  idQueryInput,
  photoPageViewSchema,
  productPageViewSchema,
  servicePageViewSchema,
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
import * as v from "valibot";

export type {
  BusinessDetailView,
  BusinessSearchItem,
  BusinessSearchQuery,
  FlyerView,
  HourView,
  PhotoView,
};

export async function fetchBusinessSearch(
  input: BusinessSearchQuery,
  baseUrl?: string,
): Promise<BusinessSearchItem[]> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(businessSearchQuery, input);

  return v.parse(businessSearchOutput, await trpcQuery("search.businesses", parsed, base));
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

export async function fetchFlyer(flyerId: string, baseUrl?: string): Promise<FlyerView> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const id = v.parse(idQueryInput, { id: flyerId }).id;

  return v.parse(flyerViewSchema, await trpcQuery("flyers.getById", { id }, base));
}
