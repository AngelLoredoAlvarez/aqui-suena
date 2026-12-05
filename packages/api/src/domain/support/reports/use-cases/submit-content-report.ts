import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type { MediaRepository } from "@aqui-suena/api/domain/media/media";
import type {
  ContentReport,
  ContentReportRepository,
  ReportReason,
  ReportTargetType,
} from "@aqui-suena/api/domain/support/reports/content-report";

export type SubmitContentReportDeps = {
  readonly reports: Pick<ContentReportRepository, "create">;
  readonly businesses: Pick<BusinessRepository, "getById">;
  readonly media: Pick<MediaRepository, "getById">;
  readonly now?: () => Date;
  readonly id?: () => string;
};

export type SubmitContentReportInput = {
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly reason: ReportReason;
  readonly details?: string;
  readonly ipHash?: string;
};

export type SubmitContentReportResult =
  | { readonly status: "recorded"; readonly report: ContentReport }
  | { readonly status: "target_not_found" };

type ResolvedTarget =
  | { readonly status: "found"; readonly businessId: string | null }
  | { readonly status: "target_not_found" };

export class SubmitContentReport {
  private readonly now: () => Date;
  private readonly id: () => string;

  constructor(private readonly deps: SubmitContentReportDeps) {
    this.now = deps.now ?? (() => new Date());
    this.id = deps.id ?? (() => crypto.randomUUID());
  }

  async execute(input: SubmitContentReportInput): Promise<SubmitContentReportResult> {
    const target = await this.resolveTarget(input.targetType, input.targetId);

    if (target.status === "target_not_found") {
      return target;
    }

    const details = input.details?.trim();

    const report = await this.deps.reports.create({
      id: this.id(),
      targetType: input.targetType,
      targetId: input.targetId,
      businessId: target.businessId,
      reason: input.reason,
      details: details === undefined || details.length === 0 ? null : details,
      ipHash: input.ipHash ?? null,
      createdAt: this.now(),
    });

    return { status: "recorded", report };
  }

  private async resolveTarget(
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<ResolvedTarget> {
    if (targetType === "business") {
      const business = await this.deps.businesses.getById(targetId);

      return business === null
        ? { status: "target_not_found" }
        : { status: "found", businessId: business.id };
    }

    const media = await this.deps.media.getById(targetId);

    if (media === null) {
      return { status: "target_not_found" };
    }

    const isSpot = media.kind === "spot-audio";

    if ((targetType === "spot") !== isSpot) {
      return { status: "target_not_found" };
    }

    return { status: "found", businessId: media.businessId };
  }
}
