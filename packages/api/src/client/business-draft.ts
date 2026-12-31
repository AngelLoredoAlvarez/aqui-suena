import { resolveApiBaseUrl, trpcMutation, trpcQuery } from "@aqui-suena/api/client/core";
import { businessDraftCatalogSchema } from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import {
  businessDraftClassificationSchema,
  businessDraftDetailsSchema,
  businessDraftFlyerSchema,
  businessDraftPlanSchema,
  saveBusinessDraftInputSchema,
} from "@aqui-suena/api/domain/directory/contracts/business-draft";
import type {
  BusinessDraftCatalog,
  BusinessDraftClassification,
  BusinessDraftDetails,
  BusinessDraftFlyer,
  BusinessDraftPlan,
} from "@aqui-suena/api/domain/directory/model/business-draft";
import * as v from "valibot";

export type {
  BusinessDraftCatalog,
  BusinessDraftClassification,
  BusinessDraftDetails,
  BusinessDraftFlyer,
  BusinessDraftPlan,
};

export type BusinessDraftRecord = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly plan: BusinessDraftPlan;
  readonly flyer: BusinessDraftFlyer;
  readonly catalog: BusinessDraftCatalog;
  readonly updatedAt: string;
};

export type SaveBusinessDraftPayload = {
  readonly classification: BusinessDraftClassification;
  readonly details: BusinessDraftDetails;
  readonly plan: BusinessDraftPlan;
  readonly flyer: BusinessDraftFlyer;
  readonly catalog: BusinessDraftCatalog;
};

const businessDraftRecordSchema = v.object({
  classification: businessDraftClassificationSchema,
  details: businessDraftDetailsSchema,
  plan: businessDraftPlanSchema,
  flyer: businessDraftFlyerSchema,
  catalog: businessDraftCatalogSchema,
  updatedAt: v.string(),
});

export async function fetchBusinessDraft(baseUrl?: string): Promise<BusinessDraftRecord | null> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const data = await trpcQuery("businessDrafts.get", undefined, base);

  return data === null ? null : v.parse(businessDraftRecordSchema, data);
}

export async function saveBusinessDraft(
  input: SaveBusinessDraftPayload,
  baseUrl?: string,
): Promise<BusinessDraftRecord> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(saveBusinessDraftInputSchema, input);

  return v.parse(
    businessDraftRecordSchema,
    await trpcMutation("businessDrafts.save", parsed, base),
  );
}
