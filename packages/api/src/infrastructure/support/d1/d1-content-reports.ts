import type {
  ContentReport,
  ContentReportRepository,
  CreateContentReportInput,
  ListContentReportsInput,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  UpdateContentReportStatusInput,
} from "@aqui-suena/api/domain/support/reports/content-report";
import { fromEpoch, toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import type { OffsetPage } from "@aqui-suena/api/shared/pagination/page";
import { paginateOffset } from "@aqui-suena/api/shared/pagination/page";

type ContentReportRow = {
  id: string;
  target_type: string;
  target_id: string;
  business_id: string | null;
  reason: string;
  details: string | null;
  status: string;
  ip_hash: string | null;
  created_at: number;
  reviewed_at: number | null;
};

const COLUMNS = [
  "id",
  "target_type",
  "target_id",
  "business_id",
  "reason",
  "details",
  "status",
  "ip_hash",
  "created_at",
  "reviewed_at",
].join(", ");

export class D1ContentReports implements ContentReportRepository {
  constructor(private readonly db: D1Database) {}

  async create(input: CreateContentReportInput): Promise<ContentReport> {
    await this.db
      .prepare(
        `INSERT INTO content_reports (${COLUMNS})
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        input.id,
        input.targetType,
        input.targetId,
        input.businessId,
        input.reason,
        input.details,
        "pending",
        input.ipHash,
        toEpoch(input.createdAt),
        null,
      )
      .run();

    return { ...input, status: "pending", reviewedAt: null };
  }

  async list(input: ListContentReportsInput): Promise<OffsetPage<ContentReport>> {
    const result = await this.db
      .prepare(
        `SELECT ${COLUMNS}
        FROM content_reports
        WHERE status = ?
        ORDER BY created_at DESC, id DESC
        LIMIT ? OFFSET ?`,
      )
      .bind(input.status, input.limit, input.offset)
      .all();

    return paginateOffset(
      result.results.map((row) => this.mapRow(row as ContentReportRow)),
      input.limit,
      input.offset,
    );
  }

  async getById(id: string): Promise<ContentReport | null> {
    const row = await this.db
      .prepare(`SELECT ${COLUMNS} FROM content_reports WHERE id = ?`)
      .bind(id)
      .first();

    return row === null ? null : this.mapRow(row as ContentReportRow);
  }

  async updateStatus(input: UpdateContentReportStatusInput): Promise<ContentReport | null> {
    const result = await this.db
      .prepare("UPDATE content_reports SET status = ?, reviewed_at = ? WHERE id = ?")
      .bind(input.status, toEpoch(input.reviewedAt), input.id)
      .run();

    return result.meta.changes === 0 ? null : this.getById(input.id);
  }

  private mapRow(row: ContentReportRow): ContentReport {
    return {
      id: row.id,
      targetType: row.target_type as ReportTargetType,
      targetId: row.target_id,
      businessId: row.business_id,
      reason: row.reason as ReportReason,
      details: row.details,
      status: row.status as ReportStatus,
      ipHash: row.ip_hash,
      createdAt: new Date(row.created_at * 1000),
      reviewedAt: row.reviewed_at === null ? null : fromEpoch(row.reviewed_at),
    };
  }
}
