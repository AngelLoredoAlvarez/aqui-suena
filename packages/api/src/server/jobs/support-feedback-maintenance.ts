import { SupportFeedback } from "@aqui-suena/api/domain/support/lexicon/use-cases/support-feedback";
import { D1ProductCatalogSearch } from "@aqui-suena/api/infrastructure/support/d1/d1-product-catalog-search";
import { D1SupportFeedbackRepository } from "@aqui-suena/api/infrastructure/support/d1/d1-support-feedback";
import { createFeatureFlags } from "@aqui-suena/api/server/composition/feature-flags";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export async function runSupportFeedbackMaintenance(env: WorkerEnv): Promise<void> {
  try {
    const repository = new D1SupportFeedbackRepository(env.aqui_suena_db);

    const feedback = new SupportFeedback({
      repository,
      vocabulary: new D1ProductCatalogSearch(env.aqui_suena_db),
      flags: createFeatureFlags(env),
      onError: (message, error) => console.error(message, error),
    });

    await feedback.maintain();
  } catch (error) {
    console.error(
      `worker: support feedback maintenance failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}
