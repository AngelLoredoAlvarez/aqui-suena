import {
  type BackgroundTasks,
  noopBackgroundTasks,
  waitUntilBackground,
} from "@aqui-suena/api/server/background";
import { createWorkerApp, createWorkerCore } from "@aqui-suena/api/server/composition/worker-app";
import { handleAdminRequest } from "@aqui-suena/api/server/http/admin-routes";
import { withRequestLogging } from "@aqui-suena/api/server/http/middleware/observability";
import { runArchiveRecovery } from "@aqui-suena/api/server/jobs/archive-recovery";
import { runCancellationSweep } from "@aqui-suena/api/server/jobs/cancellation-sweep";
import {
  runMediaInsightPurge,
  runMediaInsightRetries,
} from "@aqui-suena/api/server/jobs/media-insight-retries";
import { MEDIA_SWEEP_CRON, runMediaMaintenance } from "@aqui-suena/api/server/jobs/media-sweep";
import { runOnboardingReminders } from "@aqui-suena/api/server/jobs/onboarding-reminders";
import { runPaymentSweeps } from "@aqui-suena/api/server/jobs/payment-sweeps";
import { runRenewalReminders } from "@aqui-suena/api/server/jobs/renewal-reminders";
import { runSupportConversationCleanup } from "@aqui-suena/api/server/jobs/support-conversation-cleanup";
import { runSupportFeedbackMaintenance } from "@aqui-suena/api/server/jobs/support-feedback-maintenance";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export default {
  fetch: (request: Request, env: WorkerEnv, ctx?: ExecutionContext) =>
    withRequestLogging<WorkerEnv>((req, requestEnv) => handleFetch(req, requestEnv, ctx))(
      request,
      env,
    ),
  scheduled: handleScheduled,
};

async function handleScheduled(controller: ScheduledController, env: WorkerEnv): Promise<void> {
  if (controller.cron === MEDIA_SWEEP_CRON) {
    await runMediaMaintenance(env);

    try {
      await runMediaInsightPurge(env);
    } catch (error) {
      console.error(
        `worker: media insight purge failed: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    }

    return;
  }

  try {
    await runCancellationSweep(env);
  } catch (error) {
    console.error(
      `worker: cancellation sweep failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }

  await runArchiveRecovery(env);

  await runPaymentSweeps(env);

  try {
    await runRenewalReminders(env);
  } catch (error) {
    console.error(
      `worker: renewal reminder sweep failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }

  try {
    await runOnboardingReminders(env);
  } catch (error) {
    console.error(
      `worker: onboarding reminder sweep failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }

  try {
    await runMediaInsightRetries(env);
  } catch (error) {
    console.error(
      `worker: media insight retries failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }

  await runSupportConversationCleanup(env);

  await runSupportFeedbackMaintenance(env);
}

async function handleFetch(
  request: Request,
  env: WorkerEnv,
  ctx?: ExecutionContext,
): Promise<Response> {
  const core = createWorkerCore(env);

  const adminResponse = await handleAdminRequest(request, env, core);

  if (adminResponse !== undefined) {
    return adminResponse;
  }

  const background: BackgroundTasks =
    ctx === undefined ? noopBackgroundTasks : waitUntilBackground(ctx);

  const app = createWorkerApp(env, core, background);

  return app.fetch(request, env);
}
