import type {
  MediaInsight,
  MediaInsightsRepository,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import {
  parseMediaInsightKind,
  parseMediaInsightStatus,
  parseMediaInsightVisibility,
} from "@aqui-suena/api/domain/support/media/media-insight";
import { MAX_MEDIA_INSIGHT_ATTEMPTS } from "@aqui-suena/api/domain/support/media/media-insight-content";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import {
  decodeMediaEmbedding,
  encodeMediaEmbedding,
} from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

type MediaInsightRow = {
  id: string;
  media_id: string;
  business_id: string;
  photo_id: string | null;
  flyer_id: string | null;
  kind: string;
  visibility: string;
  ocr_text: string | null;
  caption: string | null;
  document: string;
  embedding: ArrayBuffer | number[] | null;
  embedding_model: string | null;
  content_hash: string;
  status: string;
  error: string | null;
  attempts: number;
  created_at: number;
  updated_at: number;
};

const COLUMNS = [
  "id",
  "media_id",
  "business_id",
  "photo_id",
  "flyer_id",
  "kind",
  "visibility",
  "ocr_text",
  "caption",
  "document",
  "embedding",
  "embedding_model",
  "content_hash",
  "status",
  "error",
  "attempts",
  "created_at",
  "updated_at",
].join(", ");

const UPSERT = `INSERT INTO media_insights (${COLUMNS})
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(media_id) DO UPDATE SET
  business_id = excluded.business_id,
  photo_id = excluded.photo_id,
  flyer_id = excluded.flyer_id,
  kind = excluded.kind,
  visibility = excluded.visibility,
  ocr_text = excluded.ocr_text,
  caption = excluded.caption,
  document = excluded.document,
  embedding = excluded.embedding,
  embedding_model = excluded.embedding_model,
  content_hash = excluded.content_hash,
  status = excluded.status,
  error = excluded.error,
  attempts = excluded.attempts,
  updated_at = excluded.updated_at
RETURNING *`;

export class D1MediaInsightsRepository implements MediaInsightsRepository {
  constructor(private readonly db: D1Database) {}

  async findByMediaId(mediaId: string): Promise<MediaInsight | null> {
    const row = await this.db
      .prepare(`SELECT ${COLUMNS} FROM media_insights WHERE media_id = ?`)
      .bind(mediaId)
      .first();

    return row ? this.mapRow(row as MediaInsightRow) : null;
  }

  async updateCaption(mediaId: string, caption: string): Promise<MediaInsight | null> {
    const row = await this.db
      .prepare(
        "UPDATE media_insights SET caption = ?, updated_at = ? WHERE media_id = ? RETURNING *",
      )
      .bind(caption, toEpoch(new Date()), mediaId)
      .first();

    return row ? this.mapRow(row as MediaInsightRow) : null;
  }

  async save(input: SaveMediaInsightInput): Promise<MediaInsight> {
    const id = crypto.randomUUID();
    const now = toEpoch(new Date());
    const embedding = input.embedding === null ? null : encodeMediaEmbedding(input.embedding);

    const row = await this.db
      .prepare(UPSERT)
      .bind(
        id,
        input.mediaId,
        input.businessId,
        input.photoId,
        input.flyerId,
        input.kind,
        input.visibility,
        input.ocrText,
        input.caption,
        input.document,
        embedding,
        input.embeddingModel,
        input.contentHash,
        input.status,
        input.error,
        input.attempts,
        now,
        now,
      )
      .first();

    if (!row) {
      throw new DataIntegrityError("mediaInsight", input.mediaId);
    }

    return this.mapRow(row as MediaInsightRow);
  }

  async deleteByMediaId(mediaId: string): Promise<boolean> {
    const result = await this.db
      .prepare("DELETE FROM media_insights WHERE media_id = ?")
      .bind(mediaId)
      .run();

    return result.success && (result.meta?.changes ?? 0) > 0;
  }

  async deleteExhausted(limit: number): Promise<number> {
    const result = await this.db
      .prepare(
        `DELETE FROM media_insights
        WHERE id IN (
          SELECT id FROM media_insights
          WHERE status = 'failed' AND attempts >= ${MAX_MEDIA_INSIGHT_ATTEMPTS}
          ORDER BY updated_at, id
          LIMIT ?
        )`,
      )
      .bind(limit)
      .run();

    return result.success ? (result.meta?.changes ?? 0) : 0;
  }

  async listRetryable(limit: number): Promise<MediaInsight[]> {
    const result = await this.db
      .prepare(
        `SELECT ${COLUMNS} FROM media_insights
        WHERE status = 'failed' AND attempts < ${MAX_MEDIA_INSIGHT_ATTEMPTS}
        ORDER BY updated_at, id LIMIT ?`,
      )
      .bind(limit)
      .all();

    return result.results.map((row) => this.mapRow(row as MediaInsightRow));
  }

  private mapRow(row: MediaInsightRow): MediaInsight {
    return {
      id: row.id,
      mediaId: row.media_id,
      businessId: row.business_id,
      photoId: row.photo_id,
      flyerId: row.flyer_id,
      kind: parseMediaInsightKind(row.kind),
      visibility: parseMediaInsightVisibility(row.visibility),
      ocrText: row.ocr_text,
      caption: row.caption,
      document: row.document,
      embedding: row.embedding === null ? null : decodeMediaEmbedding(row.embedding),
      embeddingModel: row.embedding_model,
      contentHash: row.content_hash,
      status: parseMediaInsightStatus(row.status),
      error: row.error,
      attempts: row.attempts,
      createdAt: new Date(row.created_at * 1000),
      updatedAt: new Date(row.updated_at * 1000),
    };
  }
}
