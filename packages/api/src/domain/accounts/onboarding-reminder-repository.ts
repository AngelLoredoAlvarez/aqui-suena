import type { EmailLocale } from "@aqui-suena/api/domain/email/email-template";

export type OnboardingReminderCandidate = {
  readonly accountId: string;
  readonly email: string;
  readonly locale: EmailLocale;
};

export type ListOnboardingReminderCandidatesInput = {
  readonly createdBefore: Date;
  readonly limit: number;
};

export interface OnboardingReminderRepository {
  listCandidates(
    input: ListOnboardingReminderCandidatesInput,
  ): Promise<OnboardingReminderCandidate[]>;
  markSent(accountId: string, sentAt: Date): Promise<void>;
}
