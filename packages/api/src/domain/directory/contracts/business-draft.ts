import {
  businessCategorySchema,
  businessSubcategorySchema,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import * as v from "valibot";

const draftTextSchema = v.pipe(v.string(), v.maxLength(500));

export const businessDraftClassificationSchema = v.object({
  category: v.nullable(businessCategorySchema),
  subcategory: v.nullable(businessSubcategorySchema),
  categoryOther: v.nullable(draftTextSchema),
  subcategoryOther: v.nullable(draftTextSchema),
});

export const businessDraftDetailsSchema = v.object({
  name: draftTextSchema,
  phone: draftTextSchema,
  whatsapp: draftTextSchema,
  address: draftTextSchema,
  hours: draftTextSchema,
  delivery: v.boolean(),
  ownsMedia: v.boolean(),
});

export const saveBusinessDraftInputSchema = v.object({
  classification: businessDraftClassificationSchema,
  details: businessDraftDetailsSchema,
});
