import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaInsightBacklog } from "@aqui-suena/api/domain/support/media/media-insight-backlog";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";

export const MEDIA_INSIGHT_BACKFILL_LIMIT = 5;
export const MEDIA_INSIGHT_BACKFILL_MAX_LIMIT = 20;

export type BackfillMediaInsightsDeps = {
  readonly backlog: MediaInsightBacklog;
  readonly ingest: Pick<IngestMediaInsight, "execute">;
  readonly flags: Pick<FeatureFlags, "isEnabled">;
  readonly limit?: number;
  readonly onError?: (message: string, error: unknown) => void;
};

export type BackfillMediaInsightsResult = {
  readonly attempted: number;
  readonly ready: number;
  readonly failed: number;
  readonly skipped: number;
  readonly remaining: number;
  readonly budgetExhausted: boolean;
  readonly disabled: boolean;
};

export class BackfillMediaInsights {
  private readonly limit: number;

  constructor(private readonly deps: BackfillMediaInsightsDeps) {
    this.limit = deps.limit ?? MEDIA_INSIGHT_BACKFILL_LIMIT;
  }

  async execute(input: { readonly limit?: number } = {}): Promise<BackfillMediaInsightsResult> {
    const enabled = await this.flagEnabled();

    if (!enabled) {
      return {
        attempted: 0,
        ready: 0,
        failed: 0,
        skipped: 0,
        remaining: await this.deps.backlog.countMissing(),
        budgetExhausted: false,
        disabled: true,
      };
    }

    const limit = this.normalizeLimit(input.limit ?? this.limit);

    const candidates = await this.deps.backlog.listMissing(limit);

    const summary = {
      attempted: 0,
      ready: 0,
      failed: 0,
      skipped: 0,
      budgetExhausted: false,
    };

    for (const candidate of candidates) {
      summary.attempted += 1;

      try {
        const result = await this.deps.ingest.execute({ mediaId: candidate.mediaId });

        if (result.status === "ready" || result.status === "unchanged") {
          summary.ready += 1;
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
        this.report(`media-backfill: ingest failed for ${candidate.mediaId}`, error);
      }
    }

    return {
      ...summary,
      remaining: await this.deps.backlog.countMissing(),
      disabled: false,
    };
  }

  private async flagEnabled(): Promise<boolean> {
    try {
      return await this.deps.flags.isEnabled("mediaContext");
    } catch (error) {
      this.report("media-backfill: flag check failed", error);

      return false;
    }
  }

  private normalizeLimit(value: number): number {
    if (!Number.isFinite(value)) return MEDIA_INSIGHT_BACKFILL_LIMIT;

    return Math.min(Math.max(Math.trunc(value), 1), MEDIA_INSIGHT_BACKFILL_MAX_LIMIT);
  }

  private report(message: string, error: unknown): void {
    if (this.deps.onError !== undefined) {
      this.deps.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
