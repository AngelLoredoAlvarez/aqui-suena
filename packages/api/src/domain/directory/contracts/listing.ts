import {
  ALL_SUBCATEGORIES,
  BUSINESS_CATEGORIES,
  type BusinessCategory,
  type BusinessSubcategory,
  classificationProblem,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import { getEntitlements } from "@aqui-suena/api/domain/plans/entitlements";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import * as v from "valibot";

export { ALL_SUBCATEGORIES, BUSINESS_CATEGORIES, type BusinessCategory, type BusinessSubcategory };

export const businessCategorySchema = v.picklist(BUSINESS_CATEGORIES);

export const businessSubcategorySchema = v.picklist(ALL_SUBCATEGORIES);

const freeTextSchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(80));

const classificationInput = {
  categoryOther: v.optional(v.nullable(freeTextSchema)),
  subcategory: v.optional(v.nullable(businessSubcategorySchema)),
  subcategoryOther: v.optional(v.nullable(freeTextSchema)),
};

/** Parses a persisted category; an unknown value is a data-integrity failure. */
export function parseBusinessCategory(value: unknown): BusinessCategory {
  const result = v.safeParse(businessCategorySchema, value);

  if (result.success) return result.output;

  throw new DataIntegrityError("category", value);
}

/** Parses a persisted subcategory; an unknown value is a data-integrity failure. */
export function parseBusinessSubcategory(value: unknown): BusinessSubcategory {
  const result = v.safeParse(businessSubcategorySchema, value);

  if (result.success) return result.output;

  throw new DataIntegrityError("subcategory", value);
}

export const listingInputSchema = v.pipe(
  v.object({
    name: v.pipe(v.string(), v.minLength(1)),
    category: businessCategorySchema,
    ...classificationInput,
    phone: v.optional(
      v.pipe(v.string(), v.regex(/^\+[1-9]\d{1,14}$/, "phone must use E.164 format")),
    ),
    email: v.optional(v.pipe(v.string(), v.email())),
    address: v.optional(v.string()),
    timezone: v.pipe(
      v.string(),
      v.minLength(1),
      v.check((tz) => {
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      }, "invalid IANA timezone"),
    ),
    delivery: v.boolean(),
    hours: v.array(
      v.pipe(
        v.object({
          day: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6)),
          openMinute: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439)),
          closeMinute: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1439)),
        }),
        v.check((h) => h.closeMinute !== h.openMinute, "open and close must differ"),
      ),
    ),
  }),
  v.check((value) => classificationProblem(value) === null, "invalid business classification"),
);

export type ListingInput = v.InferOutput<typeof listingInputSchema>;

export const createProductInputSchema = v.object({
  name: v.pipe(v.string(), v.minLength(1)),
  price: v.pipe(v.number(), v.integer(), v.minValue(1)),
});

export type CreateProductInput = v.InferOutput<typeof createProductInputSchema>;

export const addPhotoInputSchema = v.object({
  kind: v.picklist(["flyer", "logo", "product"]),
  mediaId: v.pipe(v.string(), v.minLength(1)),
});

export type AddPhotoInput = v.InferOutput<typeof addPhotoInputSchema>;

const DAY_MAP: Readonly<Record<string, number>> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export type ZonedTime = {
  readonly day: number;
  readonly minute: number;
  readonly date: string;
};

/** Resolves an instant in a business timezone, or null for an invalid or empty timezone. */
export function localTimeAt(timezone: string, now: Date): ZonedTime | null {
  if (timezone.length === 0) return null;

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = formatter.formatToParts(now);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
    const day = DAY_MAP[weekday];

    if (day === undefined) return null;

    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const year = parts.find((p) => p.type === "year")?.value ?? "";
    const month = parts.find((p) => p.type === "month")?.value ?? "";
    const dayOfMonth = parts.find((p) => p.type === "day")?.value ?? "";

    return {
      day,
      minute: hour * 60 + minute,
      date: `${year}-${month}-${dayOfMonth}`,
    };
  } catch {
    return null;
  }
}

export type OpeningStatus = "open" | "closed" | "unknown";

export type OpeningState = {
  readonly status: OpeningStatus;
  readonly currentLocalTime: string | null;
  readonly closesAt: string | null;
};

export function openingStateAt(
  hours: readonly { day: number; openMinute: number; closeMinute: number }[],
  timezone: string,
  now: Date,
): OpeningState {
  const local = localTimeAt(timezone, now);

  if (local === null) {
    return { status: "unknown", currentLocalTime: null, closesAt: null };
  }

  const currentLocalTime = `${local.date} ${formatTime12h(local.minute)}`;

  if (hours.length === 0) {
    return { status: "unknown", currentLocalTime, closesAt: null };
  }

  const candidates: { delta: number; closeMinute: number }[] = [];

  for (const h of hours) {
    if (h.openMinute === h.closeMinute) continue;

    if (h.closeMinute > h.openMinute) {
      if (h.day === local.day && local.minute >= h.openMinute && local.minute < h.closeMinute) {
        candidates.push({ delta: h.closeMinute - local.minute, closeMinute: h.closeMinute });
      }

      continue;
    }

    // Overnight range: [openMinute, 1440) on h.day and [0, closeMinute) on the next day.
    if (h.day === local.day && local.minute >= h.openMinute) {
      candidates.push({
        delta: 1440 - local.minute + h.closeMinute,
        closeMinute: h.closeMinute,
      });
    }

    if ((h.day + 1) % 7 === local.day && local.minute < h.closeMinute) {
      candidates.push({ delta: h.closeMinute - local.minute, closeMinute: h.closeMinute });
    }
  }

  const nearest = candidates.sort((left, right) => left.delta - right.delta)[0];

  if (nearest === undefined) {
    return { status: "closed", currentLocalTime, closesAt: null };
  }

  return {
    status: "open",
    currentLocalTime,
    closesAt: formatTime12h(nearest.closeMinute),
  };
}

export function isOpenNow(
  hours: readonly { day: number; openMinute: number; closeMinute: number }[],
  timezone: string,
  now: Date,
): boolean {
  return openingStateAt(hours, timezone, now).status === "open";
}

function clockParts(minute: number): { hour: number; minute: number } {
  const normalized = ((minute % 1440) + 1440) % 1440;

  return { hour: Math.floor(normalized / 60), minute: normalized % 60 };
}

export function formatTime24h(minute: number): string {
  const { hour, minute: mins } = clockParts(minute);

  return `${hour}:${String(mins).padStart(2, "0")}`;
}

export function formatTime12h(minute: number): string {
  const { hour, minute: mins } = clockParts(minute);
  const period = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${hour12}:${String(mins).padStart(2, "0")} ${period}`;
}

/**
 * Next opening time for a closed business, in the business timezone, within
 * the next seven days. Returns null when there are no weekly hours.
 */
export function nextOpeningTime(
  hours: readonly { day: number; openMinute: number; closeMinute: number }[],
  timezone: string,
  now: Date,
): string | null {
  const current = localTimeAt(timezone, now);

  if (current === null || hours.length === 0) return null;

  let best: number | null = null;

  for (const h of hours) {
    let deltaDays = (h.day - current.day + 7) % 7;

    if (deltaDays === 0 && h.openMinute <= current.minute) {
      deltaDays = 7;
    }

    const candidate = deltaDays * 1440 + h.openMinute;

    if (best === null || candidate < best) {
      best = candidate;
    }
  }

  return best === null ? null : formatTime12h(best);
}

export function deriveListingOpen(listing: ListingInput, now: Date): boolean {
  return isOpenNow(listing.hours, listing.timezone, now);
}

export function capProducts<T>(products: readonly T[], plan: PlanId): T[] {
  const cap = getEntitlements(plan).products;

  return products.slice(0, cap);
}
