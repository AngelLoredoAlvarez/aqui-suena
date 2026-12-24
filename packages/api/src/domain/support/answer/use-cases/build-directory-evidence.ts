import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/domain/directory/contracts/categories";
import { localTimeAt, openingStateAt } from "@aqui-suena/api/domain/directory/contracts/listing";
import type { BusinessDirectoryReader } from "@aqui-suena/api/domain/directory/model/business-directory";
import type { SupportDirectoryClassification } from "@aqui-suena/api/domain/support/answer/support-directory-classification";
import type {
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { matchedSupportLocation } from "@aqui-suena/api/domain/support/answer/support-location";

export const DIRECTORY_EVIDENCE_LIMIT = 10;

export type BuildDirectoryEvidenceDeps = {
  readonly directory: BusinessDirectoryReader;
  readonly now: () => Date;
  readonly limit?: number;
};

export type BuildDirectoryEvidenceInput = {
  readonly day?: number;
  readonly businessIds?: ReadonlySet<string>;
  readonly listing?: boolean;
  readonly delivery?: boolean;
  readonly location?: string;
  readonly classification?: SupportDirectoryClassification;
  readonly afterMinute?: number;
  readonly productFilterMiss?: boolean;
  readonly businessOrder?: readonly string[];
};

function reachesAfterMinute(
  hours: readonly { readonly openMinute: number; readonly closeMinute: number }[],
  afterMinute: number,
): boolean {
  return hours.some((hour) => {
    if (hour.openMinute === hour.closeMinute) return false;

    const closeMinute = hour.closeMinute > hour.openMinute ? hour.closeMinute : 1440;

    return Math.max(hour.openMinute, afterMinute) < closeMinute;
  });
}

function categoryRank(category: SupportDirectoryEntry["businessCategory"]): number {
  const rank = BUSINESS_CATEGORY_ORDER.indexOf(category);

  return rank === -1 ? BUSINESS_CATEGORY_ORDER.length : rank;
}

export class BuildDirectoryEvidence {
  private readonly limit: number;

  constructor(private readonly deps: BuildDirectoryEvidenceDeps) {
    this.limit = deps.limit ?? DIRECTORY_EVIDENCE_LIMIT;
  }

  async build(input: BuildDirectoryEvidenceInput = {}): Promise<SupportDirectoryEvidence> {
    const now = this.deps.now();
    const listings = await this.deps.directory.listVisible();
    const entries: SupportDirectoryEntry[] = [];
    let locationLabel: string | undefined;

    for (const { business, hours } of listings) {
      if (input.businessIds !== undefined && !input.businessIds.has(business.id)) {
        continue;
      }

      if (input.delivery === true && !business.delivery) {
        continue;
      }

      if (input.classification !== undefined) {
        if (business.category !== input.classification.category) continue;

        if (
          input.classification.subcategory !== null &&
          business.subcategory !== input.classification.subcategory
        ) {
          continue;
        }
      }

      if (input.location !== undefined) {
        const matched = matchedSupportLocation(business.address, input.location);

        if (matched === null) continue;

        locationLabel ??= matched;
      }

      if (input.day !== undefined) {
        const dayHours = hours.filter((hour) => hour.day === input.day);

        if (dayHours.length === 0) continue;

        if (input.afterMinute !== undefined && !reachesAfterMinute(dayHours, input.afterMinute)) {
          continue;
        }

        entries.push({
          businessId: business.id,
          businessName: business.name,
          businessCategory: business.category,
          businessAddress: business.address,
          businessPhone: business.phone,
          hours: dayHours,
          currentLocalTime: null,
          timezone: business.timezone,
          openNow: false,
          closesAt: null,
        });

        continue;
      }

      const state = openingStateAt(hours, business.timezone, now);

      if (input.listing !== true && state.status !== "open") continue;

      if (input.afterMinute !== undefined) {
        const local = localTimeAt(business.timezone, now);

        if (local === null) continue;

        if (
          !reachesAfterMinute(
            hours.filter((hour) => hour.day === local.day),
            input.afterMinute,
          )
        ) {
          continue;
        }
      }

      entries.push({
        businessId: business.id,
        businessName: business.name,
        businessCategory: business.category,
        businessAddress: business.address,
        businessPhone: business.phone,
        hours: [...hours],
        currentLocalTime: state.currentLocalTime,
        timezone: business.timezone,
        openNow: state.status === "open",
        closesAt: state.closesAt,
      });
    }

    entries.sort((left, right) => {
      if (input.businessOrder !== undefined) {
        const leftOrder = input.businessOrder.indexOf(left.businessId);
        const rightOrder = input.businessOrder.indexOf(right.businessId);
        const normalizedLeft = leftOrder === -1 ? Number.POSITIVE_INFINITY : leftOrder;
        const normalizedRight = rightOrder === -1 ? Number.POSITIVE_INFINITY : rightOrder;

        if (normalizedLeft !== normalizedRight) {
          return normalizedLeft - normalizedRight;
        }
      }

      const byCategory = categoryRank(left.businessCategory) - categoryRank(right.businessCategory);

      return byCategory !== 0
        ? byCategory
        : left.businessName.localeCompare(right.businessName, "es");
    });

    return {
      entries: entries.slice(0, this.limit),
      totalOpen: entries.length,
      ...(input.day === undefined ? {} : { requestedDay: input.day }),
      ...(input.listing === true ? { listing: true } : {}),
      ...(input.delivery === true ? { delivery: true } : {}),
      ...(input.location === undefined ? {} : { location: input.location }),
      ...(locationLabel === undefined ? {} : { locationLabel }),
      ...(input.classification === undefined ? {} : { classification: input.classification }),
      ...(input.afterMinute === undefined ? {} : { afterMinute: input.afterMinute }),
      ...(input.productFilterMiss === true ? { productFilterMiss: true } : {}),
    };
  }
}
