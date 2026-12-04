import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

export const MEDIA_EMBEDDING_DIMENSIONS = 768;

const KINDS = ["flyer", "work", "product"] as const;
const VISIBILITIES = ["public", "private"] as const;
const STATUSES = ["pending", "ready", "failed"] as const;

export type MediaInsightKind = (typeof KINDS)[number];
export type MediaInsightVisibility = (typeof VISIBILITIES)[number];
export type MediaInsightStatus = (typeof STATUSES)[number];

export type MediaInsight = {
  id: string;
  mediaId: string;
  businessId: string;
  photoId: string | null;
  flyerId: string | null;
  kind: MediaInsightKind;
  visibility: MediaInsightVisibility;
  ocrText: string | null;
  caption: string | null;
  document: string;
  embedding: number[] | null;
  embeddingModel: string | null;
  contentHash: string;
  status: MediaInsightStatus;
  error: string | null;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
};

export type SaveMediaInsightInput = Omit<MediaInsight, "id" | "createdAt" | "updatedAt">;

export interface MediaInsightsRepository {
  findByMediaId(mediaId: string): Promise<MediaInsight | null>;
  updateCaption(mediaId: string, caption: string): Promise<MediaInsight | null>;
  save(input: SaveMediaInsightInput): Promise<MediaInsight>;
  deleteByMediaId(mediaId: string): Promise<boolean>;
  deleteExhausted(limit: number): Promise<number>;
  listRetryable(limit: number): Promise<MediaInsight[]>;
}

function parseEnum<T extends string>(field: string, allowed: readonly T[], value: unknown): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }

  throw new DataIntegrityError(field, value);
}

export function parseMediaInsightKind(value: unknown): MediaInsightKind {
  return parseEnum("kind", KINDS, value);
}

export function parseMediaInsightVisibility(value: unknown): MediaInsightVisibility {
  return parseEnum("visibility", VISIBILITIES, value);
}

export function parseMediaInsightStatus(value: unknown): MediaInsightStatus {
  return parseEnum("status", STATUSES, value);
}
