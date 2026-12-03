import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { IngestMediaInsight } from "@aqui-suena/api/domain/support/use-cases/ingest-media-insight";
import { createWorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export const MEDIA_INSIGHT_RETRY_LIMIT = 10;

export type MediaInsightRetryDeps = {
  readonly flags: FeatureFlags;
  readonly ingest?: Pick<IngestMediaInsight, "retryFailed">;
};

export async function retryMediaInsights(deps: MediaInsightRetryDeps): Promise<void> {
  if (deps.ingest === undefined) {
    return;
  }

  if (!(await deps.flags.isEnabled("mediaContext"))) {
    return;
  }

  try {
    await deps.ingest.retryFailed(MEDIA_INSIGHT_RETRY_LIMIT);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";

    console.error(`worker: media insight retries failed: ${message}`);
  }
}

export async function runMediaInsightRetries(env: WorkerEnv): Promise<void> {
  const core = createWorkerCore(env);

  await retryMediaInsights({ flags: core.featureFlags, ingest: core.mediaIngest });
}
