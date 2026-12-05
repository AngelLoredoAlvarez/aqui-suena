import type { OffsetPage } from "@aqui-suena/api/shared/pagination/page";

export type ReportTargetType = "business" | "media" | "spot";

export type ReportReason =
  | "illegal"
  | "unauthorized"
  | "sexual_violence"
  | "impersonation"
  | "other";

export type ReportStatus = "pending" | "actioned" | "dismissed";

export type ContentReport = {
  readonly id: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly businessId: string | null;
  readonly reason: ReportReason;
  readonly details: string | null;
  readonly status: ReportStatus;
  readonly ipHash: string | null;
  readonly createdAt: Date;
  readonly reviewedAt: Date | null;
};

export type CreateContentReportInput = {
  readonly id: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly businessId: string | null;
  readonly reason: ReportReason;
  readonly details: string | null;
  readonly ipHash: string | null;
  readonly createdAt: Date;
};

export type ListContentReportsInput = {
  readonly status: ReportStatus;
  readonly limit: number;
  readonly offset: number;
};

export type UpdateContentReportStatusInput = {
  readonly id: string;
  readonly status: Exclude<ReportStatus, "pending">;
  readonly reviewedAt: Date;
};

export interface ContentReportRepository {
  create(input: CreateContentReportInput): Promise<ContentReport>;
  list(input: ListContentReportsInput): Promise<OffsetPage<ContentReport>>;
  getById(id: string): Promise<ContentReport | null>;
  updateStatus(input: UpdateContentReportStatusInput): Promise<ContentReport | null>;
}
