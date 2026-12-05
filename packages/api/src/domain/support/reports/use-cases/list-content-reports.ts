import type {
  ContentReport,
  ContentReportRepository,
  ReportStatus,
} from "@aqui-suena/api/domain/support/reports/content-report";
import type { OffsetPage } from "@aqui-suena/api/shared/pagination/page";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

export type ListContentReportsDeps = {
  readonly reports: Pick<ContentReportRepository, "list">;
};

export type ListContentReportsInput = {
  readonly status?: ReportStatus;
  readonly limit?: number;
  readonly offset?: number;
};

export class ListContentReports {
  constructor(private readonly deps: ListContentReportsDeps) {}

  execute(input: ListContentReportsInput = {}): Promise<OffsetPage<ContentReport>> {
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.trunc(input.limit ?? DEFAULT_LIMIT)));
    const offset = Math.max(0, Math.trunc(input.offset ?? 0));

    return this.deps.reports.list({
      status: input.status ?? "pending",
      limit,
      offset,
    });
  }
}
