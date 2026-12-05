import type { BusinessRepository } from "@aqui-suena/api/domain/directory/model/business";
import type {
  ContentReport,
  ContentReportRepository,
} from "@aqui-suena/api/domain/support/reports/content-report";

export type ResolveContentReportDeps = {
  readonly reports: Pick<ContentReportRepository, "getById" | "updateStatus">;
  readonly businesses: Pick<BusinessRepository, "update">;
  readonly now?: () => Date;
};

export type ResolveContentReportInput = {
  readonly id: string;
  readonly status: "actioned" | "dismissed";
  readonly block: boolean;
};

export type ResolveContentReportResult =
  | { readonly status: "resolved"; readonly report: ContentReport }
  | { readonly status: "not_found" }
  | { readonly status: "block_unavailable" };

export class ResolveContentReport {
  private readonly now: () => Date;

  constructor(private readonly deps: ResolveContentReportDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async execute(input: ResolveContentReportInput): Promise<ResolveContentReportResult> {
    const existing = await this.deps.reports.getById(input.id);

    if (existing === null) {
      return { status: "not_found" };
    }

    const reviewedAt = this.now();

    if (input.block) {
      if (existing.businessId === null) {
        return { status: "block_unavailable" };
      }

      const blocked = await this.deps.businesses.update(existing.businessId, {
        hiddenAt: reviewedAt,
      });

      if (blocked === null) {
        return { status: "block_unavailable" };
      }
    }

    const report = await this.deps.reports.updateStatus({
      id: input.id,
      status: input.status,
      reviewedAt,
    });

    return report === null ? { status: "not_found" } : { status: "resolved", report };
  }
}
