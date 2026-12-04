import type {
  MediaInsight,
  MediaInsightsRepository,
  SaveMediaInsightInput,
} from "@aqui-suena/api/domain/support/media/media-insight";
import type { MediaInsightKeywordIndex } from "@aqui-suena/api/domain/support/media/media-insight-keyword-index";

export class IndexedMediaInsightsRepository implements MediaInsightsRepository {
  constructor(
    private readonly insights: MediaInsightsRepository,
    private readonly index: Pick<MediaInsightKeywordIndex, "remove" | "sync">,
  ) {}

  async findByMediaId(mediaId: string): Promise<MediaInsight | null> {
    return this.insights.findByMediaId(mediaId);
  }

  async updateCaption(mediaId: string, caption: string): Promise<MediaInsight | null> {
    const insight = await this.insights.updateCaption(mediaId, caption);

    if (insight === null) {
      return null;
    }

    await this.syncIndex(insight);

    return insight;
  }

  async save(input: SaveMediaInsightInput): Promise<MediaInsight> {
    const insight = await this.insights.save(input);

    await this.syncIndex(insight);

    return insight;
  }

  async deleteByMediaId(mediaId: string): Promise<boolean> {
    const deleted = await this.insights.deleteByMediaId(mediaId);

    await this.index.remove(mediaId);

    return deleted;
  }

  async deleteExhausted(limit: number): Promise<number> {
    return this.insights.deleteExhausted(limit);
  }

  async listRetryable(limit: number): Promise<MediaInsight[]> {
    return this.insights.listRetryable(limit);
  }

  private async syncIndex(insight: MediaInsight): Promise<void> {
    if (insight.status === "ready" && insight.visibility === "public") {
      await this.index.sync(insight.mediaId);
    } else {
      await this.index.remove(insight.mediaId);
    }
  }
}
