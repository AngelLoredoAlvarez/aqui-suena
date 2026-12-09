import type { MediaInsightReingestSource } from "@aqui-suena/api/domain/support/media/media-insight-reingest-source";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

type MediaIdRow = {
  media_id: unknown;
};

type CountRow = {
  total: unknown;
};

const BASE_FROM = `FROM media_insights i
JOIN businesses b ON b.id = i.business_id
WHERE i.visibility = 'public' AND b.hidden_at IS NULL`;

export class D1MediaInsightReingestSource implements MediaInsightReingestSource {
  constructor(private readonly db: D1Database) {}

  async listPublic(limit: number): Promise<string[]> {
    const result = await this.db
      .prepare(
        `SELECT i.media_id
        ${BASE_FROM}
        ORDER BY i.updated_at ASC, i.media_id
        LIMIT ?`,
      )
      .bind(limit)
      .all();

    return result.results.map((row) => this.mapMediaId(row));
  }

  async countPublic(): Promise<number> {
    const row = await this.db.prepare(`SELECT COUNT(*) AS total ${BASE_FROM}`).first();

    if (row === null) return 0;

    const total = (row as CountRow).total;

    if (typeof total !== "number") {
      throw new DataIntegrityError("mediaInsightReingestTotal", total);
    }

    return total;
  }

  private mapMediaId(value: unknown): string {
    if (typeof value !== "object" || value === null) {
      throw new DataIntegrityError("mediaInsightReingestCandidate", value);
    }

    const mediaId = (value as MediaIdRow).media_id;

    if (typeof mediaId !== "string") {
      throw new DataIntegrityError("mediaId", mediaId);
    }

    return mediaId;
  }
}
