import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/domain/directory/contracts/categories";
import { openingStateAt } from "@aqui-suena/api/domain/directory/contracts/listing";
import type { BusinessDirectoryReader } from "@aqui-suena/api/domain/directory/model/business-directory";
import type {
  SupportDirectoryEntry,
  SupportDirectoryEvidence,
} from "@aqui-suena/api/domain/support/answer/support-evidence";

export const DIRECTORY_EVIDENCE_LIMIT = 10;

export type BuildDirectoryEvidenceDeps = {
  readonly directory: BusinessDirectoryReader;
  readonly now: () => Date;
  readonly limit?: number;
};

function categoryRank(category: SupportDirectoryEntry["businessCategory"]): number {
  const rank = BUSINESS_CATEGORY_ORDER.indexOf(category);

  return rank === -1 ? BUSINESS_CATEGORY_ORDER.length : rank;
}

export class BuildDirectoryEvidence {
  private readonly limit: number;

  constructor(private readonly deps: BuildDirectoryEvidenceDeps) {
    this.limit = deps.limit ?? DIRECTORY_EVIDENCE_LIMIT;
  }

  async build(): Promise<SupportDirectoryEvidence> {
    const now = this.deps.now();
    const listings = await this.deps.directory.listVisible();
    const open: SupportDirectoryEntry[] = [];

    for (const { business, hours } of listings) {
      const state = openingStateAt(hours, business.timezone, now);

      if (state.status !== "open") continue;

      open.push({
        businessId: business.id,
        businessName: business.name,
        businessCategory: business.category,
        businessAddress: business.address,
        businessPhone: business.phone,
        hours: [...hours],
        currentLocalTime: state.currentLocalTime,
        timezone: business.timezone,
        openNow: true,
        closesAt: state.closesAt,
      });
    }

    open.sort((left, right) => {
      const byCategory = categoryRank(left.businessCategory) - categoryRank(right.businessCategory);

      return byCategory !== 0
        ? byCategory
        : left.businessName.localeCompare(right.businessName, "es");
    });

    return {
      entries: open.slice(0, this.limit),
      totalOpen: open.length,
    };
  }
}
