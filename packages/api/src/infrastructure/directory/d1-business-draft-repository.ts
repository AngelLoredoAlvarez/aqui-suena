import {
  businessDraftCatalogSchema,
  createEmptyBusinessCatalog,
} from "@aqui-suena/api/domain/directory/contracts/business-catalog";
import {
  businessBillingPeriodSchema,
  businessDeliveryConditionsSchema,
  businessDeliveryPricingSchema,
  businessDraftCountrySchema,
  businessPlanIdSchema,
  businessSpecialHoursSchema,
  businessWeeklyHoursSchema,
} from "@aqui-suena/api/domain/directory/contracts/business-draft";
import {
  parseBusinessCategory,
  parseBusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import type {
  BusinessBillingPeriod,
  BusinessDeliveryCondition,
  BusinessDeliveryPricing,
  BusinessDraft,
  BusinessDraftCatalog,
  BusinessDraftPlan,
  BusinessDraftRepository,
  BusinessSpecialHour,
  BusinessWeeklyHour,
  SaveBusinessDraftInput,
} from "@aqui-suena/api/domain/directory/model/business-draft";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import * as v from "valibot";

type DraftRow = {
  readonly category: string | null;
  readonly subcategory: string | null;
  readonly category_other: string | null;
  readonly subcategory_other: string | null;
  readonly name: string | null;
  readonly phone: string | null;
  readonly phone_country: string | null;
  readonly whatsapp: string | null;
  readonly whatsapp_country: string | null;
  readonly address: string | null;
  readonly weekly_hours: string | null;
  readonly special_hours: string | null;
  readonly delivery: number;
  readonly delivery_pricing: string | null;
  readonly delivery_conditions: string | null;
  readonly delivery_condition_other: string | null;
  readonly owns_media: number;
  readonly offers_emergency_24h: number;
  readonly offers_24h_service: number;
  readonly plan_id: string | null;
  readonly billing_period: string | null;
  readonly flyer_owns_media: number;
  readonly catalog: string | null;
  readonly updated_at: number;
};

const DRAFT_COLUMNS =
  "category, subcategory, category_other, subcategory_other, name, phone, phone_country, whatsapp, whatsapp_country, address, weekly_hours, special_hours, delivery, delivery_pricing, delivery_conditions, delivery_condition_other, owns_media, offers_emergency_24h, offers_24h_service, plan_id, billing_period, flyer_owns_media, catalog, updated_at";

function parseJsonField<T>(
  raw: string | null,
  schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
  field: string,
  fallback: () => T,
): T {
  if (raw === null) {
    return fallback();
  }

  let value: unknown;

  try {
    value = JSON.parse(raw);
  } catch {
    throw new DataIntegrityError(field, raw);
  }

  const parsed = v.safeParse(schema, value);

  if (!parsed.success) {
    throw new DataIntegrityError(field, raw);
  }

  return parsed.output as T;
}

function parseCountry(raw: string | null, field: string): string {
  if (raw === null) {
    return "MX";
  }

  const parsed = v.safeParse(businessDraftCountrySchema, raw);

  if (!parsed.success) {
    throw new DataIntegrityError(field, raw);
  }

  return parsed.output;
}

function parseDeliveryPricing(raw: string | null): BusinessDeliveryPricing {
  if (raw === null) {
    return "free";
  }

  const parsed = v.safeParse(businessDeliveryPricingSchema, raw);

  if (!parsed.success) {
    throw new DataIntegrityError("deliveryPricing", raw);
  }

  return parsed.output;
}

function parseOptionalPlanId(raw: string | null): PlanId | null {
  if (raw === null) {
    return null;
  }

  const parsed = v.safeParse(businessPlanIdSchema, raw);

  if (!parsed.success) {
    throw new DataIntegrityError("planId", raw);
  }

  return parsed.output;
}

function parseBillingPeriod(raw: string | null): BusinessBillingPeriod {
  if (raw === null) {
    return "annual";
  }

  const parsed = v.safeParse(businessBillingPeriodSchema, raw);

  if (!parsed.success) {
    throw new DataIntegrityError("billingPeriod", raw);
  }

  return parsed.output;
}

function parseBooleanFlag(raw: unknown, field: string): boolean {
  if (raw === 1) {
    return true;
  }

  if (raw === 0) {
    return false;
  }

  throw new DataIntegrityError(field, raw);
}

export class D1BusinessDraftRepository implements BusinessDraftRepository {
  constructor(private readonly db: D1Database) {}

  async getByAccount(accountId: string): Promise<BusinessDraft | null> {
    const row = await this.db
      .prepare(`SELECT ${DRAFT_COLUMNS} FROM business_drafts WHERE account_id = ?`)
      .bind(accountId)
      .first();

    return row === null ? null : this.mapRow(row as DraftRow);
  }

  async save(accountId: string, input: SaveBusinessDraftInput): Promise<BusinessDraft> {
    const now = new Date();
    const timestamp = toEpoch(now);

    await this.db
      .prepare(
        `INSERT INTO business_drafts (account_id, category, subcategory, category_other,
        subcategory_other, name, phone, phone_country, whatsapp, whatsapp_country, address,
        weekly_hours, special_hours, delivery, delivery_pricing, delivery_conditions,
        delivery_condition_other, owns_media, offers_emergency_24h, offers_24h_service, plan_id,
        billing_period, flyer_owns_media, catalog, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(account_id) DO UPDATE SET
          category = excluded.category,
          subcategory = excluded.subcategory,
          category_other = excluded.category_other,
          subcategory_other = excluded.subcategory_other,
          name = excluded.name,
          phone = excluded.phone,
          phone_country = excluded.phone_country,
          whatsapp = excluded.whatsapp,
          whatsapp_country = excluded.whatsapp_country,
          address = excluded.address,
          weekly_hours = excluded.weekly_hours,
          special_hours = excluded.special_hours,
          delivery = excluded.delivery,
          delivery_pricing = excluded.delivery_pricing,
          delivery_conditions = excluded.delivery_conditions,
          delivery_condition_other = excluded.delivery_condition_other,
          owns_media = excluded.owns_media,
          offers_emergency_24h = excluded.offers_emergency_24h,
          offers_24h_service = excluded.offers_24h_service,
          plan_id = excluded.plan_id,
          billing_period = excluded.billing_period,
          flyer_owns_media = excluded.flyer_owns_media,
          catalog = excluded.catalog,
          updated_at = excluded.updated_at`,
      )
      .bind(
        accountId,
        input.classification.category,
        input.classification.subcategory,
        input.classification.categoryOther,
        input.classification.subcategoryOther,
        input.details.name,
        input.details.phone,
        input.details.phoneCountry,
        input.details.whatsapp,
        input.details.whatsappCountry,
        input.details.address,
        JSON.stringify(input.details.weeklyHours),
        JSON.stringify(input.details.specialHours),
        input.details.delivery ? 1 : 0,
        input.details.deliveryPricing,
        JSON.stringify(input.details.deliveryConditions),
        input.details.deliveryConditionOther,
        input.details.ownsMedia ? 1 : 0,
        input.details.offersEmergency24h ? 1 : 0,
        input.details.offers24hService ? 1 : 0,
        input.plan.planId,
        input.plan.billingPeriod,
        input.flyer.ownsMedia ? 1 : 0,
        JSON.stringify(input.catalog),
        timestamp,
      )
      .run();

    return {
      classification: { ...input.classification },
      details: { ...input.details },
      plan: { ...input.plan },
      flyer: { ...input.flyer },
      catalog: input.catalog,
      updatedAt: fromEpoch(timestamp) ?? now,
    };
  }

  async deleteByAccount(accountId: string): Promise<void> {
    await this.db.prepare("DELETE FROM business_drafts WHERE account_id = ?").bind(accountId).run();
  }

  private mapRow(row: DraftRow): BusinessDraft {
    return {
      classification: {
        category: row.category === null ? null : parseBusinessCategory(row.category),
        subcategory: row.subcategory === null ? null : parseBusinessSubcategory(row.subcategory),
        categoryOther: row.category_other,
        subcategoryOther: row.subcategory_other,
      },
      details: {
        name: row.name ?? "",
        phone: row.phone ?? "",
        phoneCountry: parseCountry(row.phone_country, "phoneCountry"),
        whatsapp: row.whatsapp ?? "",
        whatsappCountry: parseCountry(row.whatsapp_country, "whatsappCountry"),
        address: row.address ?? "",
        weeklyHours: parseJsonField<BusinessWeeklyHour[]>(
          row.weekly_hours,
          businessWeeklyHoursSchema,
          "weeklyHours",
          () => [],
        ),
        specialHours: parseJsonField<BusinessSpecialHour[]>(
          row.special_hours,
          businessSpecialHoursSchema,
          "specialHours",
          () => [],
        ),
        delivery: row.delivery === 1,
        deliveryPricing: parseDeliveryPricing(row.delivery_pricing),
        deliveryConditions: parseJsonField<BusinessDeliveryCondition[]>(
          row.delivery_conditions,
          businessDeliveryConditionsSchema,
          "deliveryConditions",
          () => [],
        ),
        deliveryConditionOther: row.delivery_condition_other ?? "",
        ownsMedia: row.owns_media === 1,
        offersEmergency24h: row.offers_emergency_24h === 1,
        offers24hService: row.offers_24h_service === 1,
      },
      plan: this.mapPlan(row),
      flyer: {
        ownsMedia: parseBooleanFlag(row.flyer_owns_media, "ownsMedia"),
      },
      catalog: parseJsonField<BusinessDraftCatalog>(
        row.catalog,
        businessDraftCatalogSchema,
        "catalog",
        createEmptyBusinessCatalog,
      ),
      updatedAt: fromEpoch(row.updated_at) ?? new Date(0),
    };
  }

  private mapPlan(row: DraftRow): BusinessDraftPlan {
    return {
      planId: parseOptionalPlanId(row.plan_id),
      billingPeriod: parseBillingPeriod(row.billing_period),
    };
  }
}
