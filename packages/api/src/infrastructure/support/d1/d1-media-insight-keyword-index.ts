import type {
  MediaInsightKeywordIndex,
  MediaInsightKeywordMatch,
  MediaInsightKeywordQuery,
} from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import {
  mediaInsightKeywordExpression,
  mediaInsightKeywordLimit,
} from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

const SYNC_SQL = `INSERT OR REPLACE INTO media_insights_fts (rowid, media_id, document, ocr_text, caption)
SELECT rowid, media_id, document, ocr_text, caption
FROM media_insights
WHERE media_id = ?`;

const REMOVE_SQL = "DELETE FROM media_insights_fts WHERE media_id = ?";

const SEARCH_SQL =
  "SELECT DISTINCT media_id FROM media_insights_fts WHERE media_insights_fts MATCH ? LIMIT ?";

export class D1MediaInsightKeywordIndex implements MediaInsightKeywordIndex {
  constructor(private readonly db: D1Database) {}

  async sync(mediaId: string): Promise<void> {
    await this.db.prepare(SYNC_SQL).bind(mediaId).run();
  }

  async remove(mediaId: string): Promise<void> {
    await this.db.prepare(REMOVE_SQL).bind(mediaId).run();
  }

  async search(query: MediaInsightKeywordQuery): Promise<MediaInsightKeywordMatch[]> {
    const expression = mediaInsightKeywordExpression(query.text);

    if (expression === null) {
      return [];
    }

    const result = await this.db
      .prepare(SEARCH_SQL)
      .bind(expression, mediaInsightKeywordLimit(query.limit))
      .all();

    return result.results.map((row) => ({ mediaId: this.mediaId(row) }));
  }

  private mediaId(row: unknown): string {
    const value =
      typeof row === "object" && row !== null
        ? (row as { media_id?: unknown }).media_id
        : undefined;

    if (typeof value !== "string" || value.length === 0) {
      throw new DataIntegrityError("mediaId", value);
    }

    return value;
  }
}
