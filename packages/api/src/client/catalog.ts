import { resolveApiBaseUrl, trpcQuery } from "@aqui-suena/api/client/core";
import type {
  BusinessDetailView,
  HourView,
  PhotoView,
  ProductView,
  ServiceView,
  WorkEntryView,
} from "@aqui-suena/api/domain/directory/contracts/detail";
import {
  businessDetailViewSchema,
  idQueryInput,
  photoPageViewSchema,
  productViewSchema,
  serviceViewSchema,
  workEntryPageViewSchema,
} from "@aqui-suena/api/domain/directory/contracts/detail";
import * as v from "valibot";

export type { BusinessDetailView, HourView, PhotoView, ProductView, ServiceView, WorkEntryView };

export type ProductDetailData = {
  readonly product: ProductView;
  readonly business: BusinessDetailView;
  readonly photos: readonly PhotoView[];
};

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
