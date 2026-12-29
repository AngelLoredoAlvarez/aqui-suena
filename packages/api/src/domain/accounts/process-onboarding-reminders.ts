import type { AccountNotifier } from "@aqui-suena/api/domain/accounts/account-notifier";
import type { OnboardingReminderRepository } from "@aqui-suena/api/domain/accounts/onboarding-reminder-repository";

export const ONBOARDING_REMINDER_DELAY_MS = 48 * 60 * 60 * 1000;
const DEFAULT_LIMIT = 20;

export type ProcessOnboardingRemindersDependencies = {
  readonly reminders: OnboardingReminderRepository;
  readonly notifier: Pick<AccountNotifier, "onboardingReminder">;
  readonly limit?: number;
  readonly now?: () => Date;
  readonly onError?: (message: string, accountId: string) => void;
};

export class ProcessOnboardingReminders {
  constructor(private readonly deps: ProcessOnboardingRemindersDependencies) {}

  async execute(): Promise<number> {
    const now = this.deps.now?.() ?? new Date();
    const createdBefore = new Date(now.getTime() - ONBOARDING_REMINDER_DELAY_MS);

    const candidates = await this.deps.reminders.listCandidates({
      createdBefore,
      limit: this.deps.limit ?? DEFAULT_LIMIT,
    });

    let processed = 0;

    for (const candidate of candidates) {
      try {
        await this.deps.notifier.onboardingReminder({
          email: candidate.email,
          locale: candidate.locale,
        });
        await this.deps.reminders.markSent(candidate.accountId, now);
        processed += 1;
      } catch (error) {
        this.deps.onError?.(
          error instanceof Error ? error.message : "unknown error",
          candidate.accountId,
        );
      }
    }

    return processed;
  }
}
