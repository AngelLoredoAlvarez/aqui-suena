import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { IngestMediaInsightResult } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";

export type MediaIngestTriggerDeps = {
  readonly flags?: FeatureFlags;
  readonly ingest?: {
    execute(input: { mediaId: string }): Promise<IngestMediaInsightResult>;
  };
  readonly background?: BackgroundTasks;
};

export type MediaIngestTriggerInput = {
  readonly mediaId: string | null;
  readonly businessId: string;
  readonly accountId: string;
};

export function scheduleMediaIngest(
  deps: MediaIngestTriggerDeps,
  input: MediaIngestTriggerInput,
): void {
  const { flags, ingest, background } = deps;
  const { mediaId } = input;

  if (mediaId === null || flags === undefined || ingest === undefined || background === undefined) {
    return;
  }

  background.run(
    (async () => {
      try {
        const enabled = await flags.isEnabled("mediaContext", {
          businessId: input.businessId,
          accountId: input.accountId,
        });

        if (!enabled) return;

        await ingest.execute({ mediaId });
      } catch (error) {
        const message = error instanceof Error ? error.message : "unknown error";

        console.error(`media ingest trigger failed for ${mediaId}: ${message}`);
      }
    })(),
  );
}
