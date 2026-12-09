import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaInsightReingestSource } from "@aqui-suena/api/domain/support/media/media-insight-reingest-source";
import { MEDIA_INSIGHT_BACKFILL_MAX_LIMIT } from "@aqui-suena/api/domain/support/media/use-cases/backfill-media-insights";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";

export const MEDIA_INSIGHT_REINGEST_LIMIT = 10;
export const MEDIA_INSIGHT_REINGEST_MAX_LIMIT = MEDIA_INSIGHT_BACKFILL_MAX_LIMIT;

export type ReingestMediaInsightsDeps = {
  readonly source: MediaInsightReingestSource;
  readonly ingest: Pick<IngestMediaInsight, "execute">;
  readonly flags: Pick<FeatureFlags, "isEnabled">;
  readonly limit?: number;
  readonly onError?: (message: string, error: unknown) => void;
};

export type ReingestMediaInsightsResult = {
  readonly attempted: number;
  readonly ready: number;
  readonly unchanged: number;
  readonly failed: number;
  readonly skipped: number;
  readonly remaining: number;
  readonly budgetExhausted: boolean;
  readonly disabled: boolean;
};

export class ReingestMediaInsights {
  private readonly limit: number;

  constructor(private readonly deps: ReingestMediaInsightsDeps) {
    this.limit = deps.limit ?? MEDIA_INSIGHT_REINGEST_LIMIT;
  }

  async execute(input: { readonly limit?: number } = {}): Promise<ReingestMediaInsightsResult> {
    const enabled = await this.flagEnabled();
    const total = await this.deps.source.countPublic();

    if (!enabled) {
      return {
        attempted: 0,
        ready: 0,
        unchanged: 0,
        failed: 0,
        skipped: 0,
        remaining: total,
        budgetExhausted: false,
        disabled: true,
      };
    }

    const limit = this.normalizeLimit(input.limit ?? this.limit);

    const mediaIds = await this.deps.source.listPublic(limit);

    const summary = {
      attempted: 0,
      ready: 0,
      unchanged: 0,
      failed: 0,
      skipped: 0,
      budgetExhausted: false,
    };

    for (const mediaId of mediaIds) {
      summary.attempted += 1;

      try {
        const result = await this.deps.ingest.execute({ mediaId });

        if (result.status === "ready") {
          summary.ready += 1;
        } else if (result.status === "unchanged") {
          summary.unchanged += 1;
        } else if (result.status === "failed") {
          summary.failed += 1;
        } else {
          summary.skipped += 1;

          if (result.reason === "budget_exhausted") {
            summary.budgetExhausted = true;
            break;
          }
        }
      } catch (error) {
        if (error instanceof AiBudgetExceededError) {
          summary.budgetExhausted = true;
          break;
        }

        summary.failed += 1;
        this.report(`media-reingest: ingest failed for ${mediaId}`, error);
      }
    }

    return {
      ...summary,
      remaining: Math.max(0, total - summary.attempted),
      disabled: false,
    };
  }

  private async flagEnabled(): Promise<boolean> {
    try {
      return await this.deps.flags.isEnabled("mediaContext");
    } catch (error) {
      this.report("media-reingest: flag check failed", error);

      return false;
    }
  }

  private normalizeLimit(value: number): number {
    if (!Number.isFinite(value)) return MEDIA_INSIGHT_REINGEST_LIMIT;

    return Math.min(Math.max(Math.trunc(value), 1), MEDIA_INSIGHT_REINGEST_MAX_LIMIT);
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
