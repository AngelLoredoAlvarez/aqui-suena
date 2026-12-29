import { ProcessOnboardingReminders } from "@aqui-suena/api/domain/accounts/process-onboarding-reminders";
import { D1OnboardingReminderRepository } from "@aqui-suena/api/infrastructure/accounts/d1-onboarding-reminder-repository";
import { createAccountNotifier } from "@aqui-suena/api/server/composition/email";
import type { WorkerEnv } from "@aqui-suena/api/server/worker-env";

export async function runOnboardingReminders(env: WorkerEnv): Promise<void> {
  const notifier = createAccountNotifier({
    apiKey: env.RESEND_API_KEY,
    from: env.RESEND_FROM,
    appUrl: env.EMAIL_APP_URL,
    supportEmail: env.EMAIL_SUPPORT_ADDRESS,
  });

  if (notifier === undefined) {
    console.error("worker: onboarding reminders skipped, email is unconfigured");

    return;
  }

  const reminders = new D1OnboardingReminderRepository(env.aqui_suena_db);

  await new ProcessOnboardingReminders({
    reminders,
    notifier,
    onError: (message, accountId) =>
      console.error(`worker: onboarding reminder for ${accountId} failed: ${message}`),
  }).execute();
}
