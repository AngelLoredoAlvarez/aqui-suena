import { businessDraftCatalogSchema } from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import {
  businessCategorySchema,
  businessSubcategorySchema,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import * as v from "valibot";

const draftTextSchema = v.pipe(v.string(), v.maxLength(500));
const draftDateSchema = v.pipe(v.string(), v.maxLength(10));
const draftTimeSchema = v.pipe(v.string(), v.maxLength(5));

export const businessDraftClassificationSchema = v.object({
  category: v.nullable(businessCategorySchema),
  subcategory: v.nullable(businessSubcategorySchema),
  categoryOther: v.nullable(draftTextSchema),
  subcategoryOther: v.nullable(draftTextSchema),
});

export const businessDraftCountrySchema = v.pipe(v.string(), v.regex(/^[A-Z]{2}$/));

export const businessTimeRangeSchema = v.object({
  open: draftTimeSchema,
  close: draftTimeSchema,
});

export const businessWeeklyHourSchema = v.object({
  day: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6)),
  open: draftTimeSchema,
  close: draftTimeSchema,
});

export const businessSpecialHourSchema = v.object({
  date: draftDateSchema,
  label: draftTextSchema,
  closed: v.boolean(),
  ranges: v.array(businessTimeRangeSchema),
});

export const businessDeliveryPricingSchema = v.picklist(["free", "paid"]);

export const businessDeliveryConditionSchema = v.picklist([
  "distance",
  "zone",
  "minimum-order",
  "schedule",
  "other",
]);

export const businessWeeklyHoursSchema = v.array(businessWeeklyHourSchema);
export const businessSpecialHoursSchema = v.array(businessSpecialHourSchema);
export const businessDeliveryConditionsSchema = v.array(businessDeliveryConditionSchema);

export const businessDraftDetailsSchema = v.object({
  name: draftTextSchema,
  phone: draftTextSchema,
  phoneCountry: businessDraftCountrySchema,
  whatsapp: draftTextSchema,
  whatsappCountry: businessDraftCountrySchema,
  address: draftTextSchema,
  weeklyHours: businessWeeklyHoursSchema,
  specialHours: businessSpecialHoursSchema,
  delivery: v.boolean(),
  deliveryPricing: businessDeliveryPricingSchema,
  deliveryConditions: businessDeliveryConditionsSchema,
  deliveryConditionOther: draftTextSchema,
  ownsMedia: v.boolean(),
  offersEmergency24h: v.boolean(),
  offers24hService: v.boolean(),
});

export const businessBillingPeriodSchema = v.picklist(["monthly", "annual"]);

export const businessPlanIdSchema = v.picklist(["community", "trades", "commerce"]);

export const businessDraftPlanSchema = v.object({
  planId: v.nullable(businessPlanIdSchema),
  billingPeriod: businessBillingPeriodSchema,
});

export const businessDraftFlyerSchema = v.object({
  ownsMedia: v.boolean(),
});

export const saveBusinessDraftInputSchema = v.object({
  classification: businessDraftClassificationSchema,
  details: businessDraftDetailsSchema,
  plan: businessDraftPlanSchema,
  flyer: businessDraftFlyerSchema,
  catalog: businessDraftCatalogSchema,
});
