import type {
  ContentReport,
  ContentReportRepository,
  CreateContentReportInput,
  ListContentReportsInput,
  UpdateContentReportStatusInput,
} from "@aqui-suena/api/domain/support/reports/content-report";
import type { OffsetPage } from "@aqui-suena/api/shared/pagination/page";
import { paginateOffset } from "@aqui-suena/api/shared/pagination/page";

export class InMemoryContentReports implements ContentReportRepository {
  private readonly reports: ContentReport[];

  constructor(initial: ContentReport[] = []) {
    this.reports = [...initial];
  }

  async create(input: CreateContentReportInput): Promise<ContentReport> {
    const report: ContentReport = { ...input, status: "pending", reviewedAt: null };

    this.reports.push(report);

    return report;
  }

  async list(input: ListContentReportsInput): Promise<OffsetPage<ContentReport>> {
    const matching = this.reports
      .filter((report) => report.status === input.status)
      .sort(
        (left, right) =>
          right.createdAt.getTime() - left.createdAt.getTime() || right.id.localeCompare(left.id),
      );

    return paginateOffset(
      matching.slice(input.offset, input.offset + input.limit),
      input.limit,
      input.offset,
    );
  }

  async getById(id: string): Promise<ContentReport | null> {
    return this.reports.find((report) => report.id === id) ?? null;
  }

  async updateStatus(input: UpdateContentReportStatusInput): Promise<ContentReport | null> {
    const index = this.reports.findIndex((report) => report.id === input.id);
    const current = this.reports[index];

    if (current === undefined) {
      return null;
    }

    const updated: ContentReport = {
      ...current,
      status: input.status,
      reviewedAt: input.reviewedAt,
    };

    this.reports[index] = updated;

    return updated;
  }
}
