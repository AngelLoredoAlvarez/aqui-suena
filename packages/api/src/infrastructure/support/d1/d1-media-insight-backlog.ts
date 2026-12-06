import type {
  MediaInsightBackfillCandidate,
  MediaInsightBacklog,
} from "@aqui-suena/api/domain/support/media/media-insight-backlog";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

type CandidateRow = {
  media_id: unknown;
  business_id: unknown;
  account_id: unknown;
};

type CountRow = {
  total: unknown;
};

const BASE_FROM = `FROM media m
JOIN businesses b ON b.id = m.business_id
LEFT JOIN media_insights i ON i.media_id = m.id
WHERE i.media_id IS NULL
  AND b.hidden_at IS NULL
  AND m.kind IN ('flyer', 'product-photo')`;

export class D1MediaInsightBacklog implements MediaInsightBacklog {
  constructor(private readonly db: D1Database) {}

  async listMissing(limit: number): Promise<MediaInsightBackfillCandidate[]> {
    const result = await this.db
      .prepare(
        `SELECT m.id AS media_id, m.business_id, b.account_id
        ${BASE_FROM}
        ORDER BY m.created_at, m.id
        LIMIT ?`,
      )
      .bind(limit)
      .all();

    return result.results.map((row) => this.mapCandidate(row));
  }

  async countMissing(): Promise<number> {
    const row = await this.db.prepare(`SELECT COUNT(*) AS total ${BASE_FROM}`).first();

    if (row === null) return 0;

    const total = (row as CountRow).total;

    if (typeof total !== "number") {
      throw new DataIntegrityError("mediaInsightBacklogTotal", total);
    }

    return total;
  }

  private mapCandidate(value: unknown): MediaInsightBackfillCandidate {
    if (typeof value !== "object" || value === null) {
      throw new DataIntegrityError("mediaInsightBacklogCandidate", value);
    }

    const row = value as CandidateRow;

    return {
      mediaId: this.string("mediaId", row.media_id),
      businessId: this.string("businessId", row.business_id),
      accountId: this.string("accountId", row.account_id),
    };
  }

  private string(field: string, value: unknown): string {
    if (typeof value !== "string") {
      throw new DataIntegrityError(field, value);
    }

    return value;
  }
}
