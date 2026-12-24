import * as v from "valibot";

export const businessDetailViewSchema = v.object({
  id: v.string(),
  name: v.string(),
  category: v.string(),
  subcategory: v.nullable(v.string()),
  categoryOther: v.nullable(v.string()),
  subcategoryOther: v.nullable(v.string()),
  phone: v.nullable(v.string()),
  address: v.nullable(v.string()),
  delivery: v.boolean(),
  isOpen: v.boolean(),
});

export const hourViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  day: v.number(),
  openMinute: v.number(),
  closeMinute: v.number(),
});

export const productViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  name: v.string(),
  description: v.nullable(v.string()),
  price: v.number(),
});

export const serviceViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  name: v.string(),
  description: v.nullable(v.string()),
  basePrice: v.nullable(v.number()),
});

export const photoViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  kind: v.string(),
  workEntryId: v.nullable(v.string()),
  productId: v.nullable(v.string()),
  url: v.nullable(v.string()),
});

export const workEntryViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  title: v.string(),
  description: v.nullable(v.string()),
});

export const flyerViewSchema = v.object({
  id: v.string(),
  businessId: v.string(),
  url: v.nullable(v.string()),
});

export const productPageViewSchema = v.object({
  items: v.array(productViewSchema),
  limit: v.number(),
  offset: v.number(),
  nextOffset: v.nullable(v.number()),
});

export const photoPageViewSchema = v.object({
  items: v.array(photoViewSchema),
  limit: v.number(),
  offset: v.number(),
  nextOffset: v.nullable(v.number()),
});

export const servicePageViewSchema = v.object({
  items: v.array(serviceViewSchema),
  limit: v.number(),
  offset: v.number(),
  nextOffset: v.nullable(v.number()),
});

export const workEntryPageViewSchema = v.object({
  items: v.array(workEntryViewSchema),
  limit: v.number(),
  offset: v.number(),
  nextOffset: v.nullable(v.number()),
});

export type BusinessDetailView = v.InferOutput<typeof businessDetailViewSchema>;
export type HourView = v.InferOutput<typeof hourViewSchema>;
export type ProductView = v.InferOutput<typeof productViewSchema>;
export type ServiceView = v.InferOutput<typeof serviceViewSchema>;
export type PhotoView = v.InferOutput<typeof photoViewSchema>;
export type WorkEntryView = v.InferOutput<typeof workEntryViewSchema>;
export type FlyerView = v.InferOutput<typeof flyerViewSchema>;
export type ProductPageView = v.InferOutput<typeof productPageViewSchema>;
export type ServicePageView = v.InferOutput<typeof servicePageViewSchema>;
export type PhotoPageView = v.InferOutput<typeof photoPageViewSchema>;
export type WorkEntryPageView = v.InferOutput<typeof workEntryPageViewSchema>;

export const idQueryInput = v.object({ id: v.pipe(v.string(), v.minLength(1)) });
