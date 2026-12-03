import { parseMediaInsightKind } from "@aqui-suena/api/domain/support/media-insight";
import type {
  MediaInsightCandidate,
  MediaInsightCandidateFilter,
  MediaInsightCandidateIdsQuery,
  MediaInsightCandidateQuery,
  MediaInsightCandidates,
} from "@aqui-suena/api/domain/support/media-insight-candidates";
import { decodeMediaEmbedding } from "@aqui-suena/api/infrastructure/support/media-embedding-codec";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

type MediaInsightCandidateRow = {
  media_id: unknown;
  business_id: unknown;
  kind: unknown;
  document: unknown;
  ocr_text: unknown;
  caption: unknown;
  embedding: ArrayBuffer | number[] | null;
};

const COLUMNS = "i.media_id, i.business_id, i.kind, i.document, i.ocr_text, i.caption, i.embedding";

const BASE_WHERE =
  "i.status = 'ready' AND i.visibility = 'public' AND i.embedding IS NOT NULL AND b.hidden_at IS NULL";

export class D1MediaInsightCandidates implements MediaInsightCandidates {
  constructor(private readonly db: D1Database) {}

  async list(query: MediaInsightCandidateQuery): Promise<MediaInsightCandidate[]> {
    const { clauses, params } = this.filterClauses(query);
    const where = [BASE_WHERE, ...clauses].join(" AND ");
    const sql = `SELECT ${COLUMNS} FROM media_insights i JOIN businesses b ON b.id = i.business_id WHERE ${where} ORDER BY i.updated_at DESC, i.media_id LIMIT ?`;

    const result = await this.db
      .prepare(sql)
      .bind(...params, query.limit)
      .all();

    return result.results.map((row) => this.mapRow(row));
  }

  async listByMediaIds(query: MediaInsightCandidateIdsQuery): Promise<MediaInsightCandidate[]> {
    if (query.mediaIds.length === 0) {
      return [];
    }

    const { clauses, params } = this.filterClauses(query);
    const placeholders = query.mediaIds.map(() => "?").join(", ");
    const where = [BASE_WHERE, ...clauses, `i.media_id IN (${placeholders})`].join(" AND ");
    const sql = `SELECT ${COLUMNS} FROM media_insights i JOIN businesses b ON b.id = i.business_id WHERE ${where} ORDER BY i.updated_at DESC, i.media_id`;

    const result = await this.db
      .prepare(sql)
      .bind(...params, ...query.mediaIds)
      .all();

    return result.results.map((row) => this.mapRow(row));
  }

  private filterClauses(filter: MediaInsightCandidateFilter): {
    clauses: string[];
    params: string[];
  } {
    const clauses: string[] = [];
    const params: string[] = [];

    if (filter.businessId !== undefined) {
      clauses.push("i.business_id = ?");
      params.push(filter.businessId);
    }

    if (filter.kind !== undefined) {
      clauses.push("i.kind = ?");
      params.push(filter.kind);
    }

    if (filter.category !== undefined) {
      clauses.push("b.category = ?");
      params.push(filter.category);
    }

    return { clauses, params };
  }

  private mapRow(value: unknown): MediaInsightCandidate {
    if (typeof value !== "object" || value === null) {
      throw new DataIntegrityError("mediaInsightCandidate", value);
    }

    const row = value as MediaInsightCandidateRow;

    if (row.embedding === null) {
      throw new DataIntegrityError("embedding", null);
    }

    return {
      mediaId: this.string("mediaId", row.media_id),
      businessId: this.string("businessId", row.business_id),
      kind: parseMediaInsightKind(row.kind),
      document: this.string("document", row.document),
      ocrText: this.nullableString("ocrText", row.ocr_text),
      caption: this.nullableString("caption", row.caption),
      embedding: decodeMediaEmbedding(row.embedding),
    };
  }

  private string(field: string, value: unknown): string {
    if (typeof value !== "string") {
      throw new DataIntegrityError(field, value);
    }

    return value;
  }

  private nullableString(field: string, value: unknown): string | null {
    if (value === null) {
      return null;
    }

    return this.string(field, value);
  }
}
