import {
  type BackgroundTasks,
  noopBackgroundTasks,
  waitUntilBackground,
} from "@aqui-suena/api/server/background";
import {
  createWorkerApp,
  createWorkerCore,
  type WorkerCore,
} from "@aqui-suena/api/server/composition/worker-app";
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

type ScheduledJob = {
  readonly name: string;
  readonly run: (env: WorkerEnv) => Promise<void>;
};

async function runScheduledJob(job: ScheduledJob, env: WorkerEnv): Promise<void> {
  try {
    await job.run(env);
  } catch (error) {
    console.error(
      `worker: ${job.name} failed: ${error instanceof Error ? error.message : "unknown error"}`,
    );
  }
}

async function runJobGroup(jobs: readonly ScheduledJob[], env: WorkerEnv): Promise<void> {
  for (const job of jobs) {
    await runScheduledJob(job, env);
  }
}

async function handleScheduled(controller: ScheduledController, env: WorkerEnv): Promise<void> {
  if (controller.cron === MEDIA_SWEEP_CRON) {
    await runScheduledJob({ name: "media maintenance", run: runMediaMaintenance }, env);
    await runScheduledJob({ name: "media insight purge", run: runMediaInsightPurge }, env);

    return;
  }

  // Groups keep their internal order (invoicing, then billing, then the rest)
  // while independent groups overlap instead of running back to back.
  const groups: readonly (readonly ScheduledJob[])[] = [
    [
      { name: "cancellation sweep", run: runCancellationSweep },
      { name: "archive recovery", run: runArchiveRecovery },
    ],
    [
      { name: "payment sweeps", run: runPaymentSweeps },
      { name: "renewal reminder sweep", run: runRenewalReminders },
    ],
    [{ name: "onboarding reminder sweep", run: runOnboardingReminders }],
    [{ name: "media insight retries", run: runMediaInsightRetries }],
    [
      { name: "support conversation cleanup", run: runSupportConversationCleanup },
      { name: "support feedback maintenance", run: runSupportFeedbackMaintenance },
    ],
  ];

  await Promise.allSettled(groups.map((group) => runJobGroup(group, env)));
}

interface WorkerInstance {
  readonly core: WorkerCore;
  readonly app: ReturnType<typeof createWorkerApp>;
}

const workerInstances = new WeakMap<object, WorkerInstance>();

function resolveWorker(env: WorkerEnv): WorkerInstance {
  const key = (env.aqui_suena_db ?? env) as object;

  const cached = workerInstances.get(key);

  if (cached !== undefined) return cached;

  const core = createWorkerCore(env);

  const instance: WorkerInstance = { core, app: createWorkerApp(env, core) };

  workerInstances.set(key, instance);

  return instance;
}

async function handleFetch(
  request: Request,
  env: WorkerEnv,
  ctx?: ExecutionContext,
): Promise<Response> {
  const { core, app } = resolveWorker(env);

  const adminResponse = await handleAdminRequest(request, env, core);

  if (adminResponse !== undefined) {
    return adminResponse;
  }

  const background: BackgroundTasks =
    ctx === undefined ? noopBackgroundTasks : waitUntilBackground(ctx);

  return app.fetch(request, { backgroundTasks: background });
}
