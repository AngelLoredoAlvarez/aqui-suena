import type {
  MediaInsight,
  MediaInsightsRepository,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import { MAX_MEDIA_INSIGHT_ATTEMPTS } from "@aqui-suena/api/domain/support/media/media-insight-content";

export class InMemoryMediaInsightsRepository implements MediaInsightsRepository {
  constructor(private readonly items: MediaInsight[] = []) {}

  async findByMediaId(mediaId: string): Promise<MediaInsight | null> {
    return this.items.find((item) => item.mediaId === mediaId) ?? null;
  }

  async updateCaption(mediaId: string, caption: string): Promise<MediaInsight | null> {
    const index = this.items.findIndex((item) => item.mediaId === mediaId);
    const current = index === -1 ? undefined : this.items[index];

    if (current === undefined) {
      return null;
    }

    const updated: MediaInsight = { ...current, caption, updatedAt: new Date() };

    this.items[index] = updated;

    return updated;
  }

  async save(input: SaveMediaInsightInput): Promise<MediaInsight> {
    const now = new Date();
    const index = this.items.findIndex((item) => item.mediaId === input.mediaId);
    const current = index === -1 ? undefined : this.items[index];

    if (current === undefined) {
      const insight: MediaInsight = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };

      this.items.push(insight);

      return insight;
    }

    const updated: MediaInsight = { ...current, ...input, updatedAt: now };

    this.items[index] = updated;

    return updated;
  }

  async deleteByMediaId(mediaId: string): Promise<boolean> {
    const index = this.items.findIndex((item) => item.mediaId === mediaId);

    if (index === -1) return false;

    this.items.splice(index, 1);

    return true;
  }

  async deleteExhausted(limit: number): Promise<number> {
    const exhausted = this.items
      .filter((item) => item.status === "failed" && item.attempts >= MAX_MEDIA_INSIGHT_ATTEMPTS)
      .slice(0, limit);

    for (const item of exhausted) {
      const index = this.items.findIndex((candidate) => candidate.id === item.id);

      if (index !== -1) {
        this.items.splice(index, 1);
      }
    }

    return exhausted.length;
  }

  async listRetryable(limit: number): Promise<MediaInsight[]> {
    return this.items
      .filter((item) => item.status === "failed" && item.attempts < MAX_MEDIA_INSIGHT_ATTEMPTS)
      .slice(0, limit);
  }
}
