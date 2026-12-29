import type {
  ListOnboardingReminderCandidatesInput,
  OnboardingReminderCandidate,
  OnboardingReminderRepository,
} from "@aqui-suena/api/domain/accounts/onboarding-reminder-repository";
import { resolveEmailLocale } from "@aqui-suena/api/domain/email/email-template";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";

type CandidateRow = {
  readonly id: string;
  readonly email: string;
  readonly locale: string | null;
};

export class D1OnboardingReminderRepository implements OnboardingReminderRepository {
  constructor(private readonly db: D1Database) {}

  async listCandidates(
    input: ListOnboardingReminderCandidatesInput,
  ): Promise<OnboardingReminderCandidate[]> {
    const result = await this.db
      .prepare(
        `SELECT a.id, a.email, p.locale AS locale
        FROM accounts a
        LEFT JOIN account_preferences p ON p.account_id = a.id
        WHERE a.deleted_at IS NULL
          AND a.created_at <= ?
          AND p.onboarding_reminder_sent_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM businesses b WHERE b.account_id = a.id)
        ORDER BY a.created_at ASC, a.id ASC
        LIMIT ?`,
      )
      .bind(toEpoch(input.createdBefore), input.limit)
      .all();

    return result.results.map((raw) => {
      const row = raw as CandidateRow;

      return {
        accountId: row.id,
        email: row.email,
        locale: resolveEmailLocale(row.locale),
      };
    });
  }

  async markSent(accountId: string, sentAt: Date): Promise<void> {
    const timestamp = toEpoch(sentAt);

    await this.db
      .prepare(
        `INSERT INTO account_preferences (account_id, onboarding_reminder_sent_at, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(account_id) DO UPDATE SET
          onboarding_reminder_sent_at = excluded.onboarding_reminder_sent_at,
          updated_at = excluded.updated_at`,
      )
      .bind(accountId, timestamp, timestamp)
      .run();
  }
}
