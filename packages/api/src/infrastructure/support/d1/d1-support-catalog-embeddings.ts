import {
  parseSupportCatalogEntryKind,
  type SupportCatalogCandidate,
  type SupportCatalogCandidateQuery,
  type SupportCatalogEmbeddingIndex,
  type SupportCatalogEntryChanges,
  type SupportCatalogStoredEntry,
} from "@aqui-suena/api/domain/support/catalog/support-catalog";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";
import {
  decodeMediaEmbedding,
  encodeMediaEmbedding,
} from "@aqui-suena/api/infrastructure/support/codec/media-embedding-codec";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

type CandidateRow = {
  kind: string;
  target_id: string;
  business_id: string;
  document: string;
  embedding: ArrayBuffer | number[] | null;
};

type StoredRow = CandidateRow & {
  embedding_model: string;
  content_hash: string;
};

const CANDIDATE_SQL = `SELECT e.kind, e.target_id, e.business_id, e.document, e.embedding
  FROM support_catalog_embeddings e
  JOIN businesses b ON b.id = e.business_id
  LEFT JOIN products p ON e.kind = 'product' AND p.id = e.target_id
  WHERE b.hidden_at IS NULL
    AND e.embedding_model = ?
    AND (e.kind = 'business' OR p.id IS NOT NULL)`;

const UPSERT_CHUNK_SIZE = 8;

export class D1SupportCatalogEmbeddings implements SupportCatalogEmbeddingIndex {
  constructor(private readonly db: D1Database) {}

  async list(query: SupportCatalogCandidateQuery): Promise<SupportCatalogCandidate[]> {
    const clauses = [CANDIDATE_SQL];
    const params: (string | number)[] = [query.embeddingModel];

    if (query.kind !== undefined) {
      clauses.push("AND e.kind = ?");
      params.push(query.kind);
    }

    clauses.push("ORDER BY e.updated_at DESC, e.kind, e.target_id LIMIT ?");
    params.push(query.limit);

    const result = await this.db
      .prepare(clauses.join(" "))
      .bind(...params)
      .all();

    return (result.results as CandidateRow[]).map((row) => this.mapCandidate(row));
  }

  async listByBusiness(businessId: string): Promise<SupportCatalogStoredEntry[]> {
    const result = await this.db
      .prepare(
        `SELECT kind, target_id, business_id, document, embedding, embedding_model, content_hash
        FROM support_catalog_embeddings
        WHERE business_id = ?
        ORDER BY kind, target_id`,
      )
      .bind(businessId)
      .all();

    return (result.results as StoredRow[]).map((row) => this.mapStored(row));
  }

  async saveChanges(changes: SupportCatalogEntryChanges): Promise<void> {
    if (changes.upsert.length === 0 && changes.remove.length === 0) {
      return;
    }

    const now = toEpoch(new Date());
    const statements: D1PreparedStatement[] = [];

    for (const key of changes.remove) {
      statements.push(
        this.db
          .prepare("DELETE FROM support_catalog_embeddings WHERE kind = ? AND target_id = ?")
          .bind(key.kind, key.targetId),
      );
    }

    for (let offset = 0; offset < changes.upsert.length; offset += UPSERT_CHUNK_SIZE) {
      const chunk = changes.upsert.slice(offset, offset + UPSERT_CHUNK_SIZE);
      const placeholders = chunk.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");

      const params = chunk.flatMap((entry) => [
        entry.kind,
        entry.targetId,
        entry.businessId,
        entry.document,
        encodeMediaEmbedding(entry.embedding),
        entry.embeddingModel,
        entry.contentHash,
        now,
      ]);

      statements.push(
        this.db
          .prepare(
            `INSERT INTO support_catalog_embeddings
              (kind, target_id, business_id, document, embedding, embedding_model, content_hash, updated_at)
            VALUES ${placeholders}
            ON CONFLICT(kind, target_id) DO UPDATE SET
              business_id = excluded.business_id,
              document = excluded.document,
              embedding = excluded.embedding,
              embedding_model = excluded.embedding_model,
              content_hash = excluded.content_hash,
              updated_at = excluded.updated_at`,
          )
          .bind(...params),
      );
    }

    await this.db.batch(statements);
  }

  async removeBusiness(businessId: string): Promise<void> {
    await this.db
      .prepare("DELETE FROM support_catalog_embeddings WHERE business_id = ?")
      .bind(businessId)
      .run();
  }

  private mapCandidate(row: CandidateRow): SupportCatalogCandidate {
    return {
      kind: parseSupportCatalogEntryKind(row.kind),
      targetId: this.stringField("targetId", row.target_id),
      businessId: this.stringField("businessId", row.business_id),
      document: this.stringField("document", row.document),
      embedding: this.embedding(row.embedding),
    };
  }

  private mapStored(row: StoredRow): SupportCatalogStoredEntry {
    return {
      kind: parseSupportCatalogEntryKind(row.kind),
      targetId: this.stringField("targetId", row.target_id),
      businessId: this.stringField("businessId", row.business_id),
      document: this.stringField("document", row.document),
      embedding: this.embedding(row.embedding),
      embeddingModel: this.stringField("embeddingModel", row.embedding_model),
      contentHash: this.stringField("contentHash", row.content_hash),
    };
  }

  private embedding(value: CandidateRow["embedding"]): number[] {
    if (value === null) {
      throw new DataIntegrityError("embedding", null);
    }

    return decodeMediaEmbedding(value);
  }

  private stringField(field: string, value: unknown): string {
    if (typeof value !== "string") {
      throw new DataIntegrityError(field, value);
    }

    return value;
  }
}
