import {
  MODERATION_DAILY_ATTEMPT_LIMIT,
  type ModerationAbuseCounter,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";

export type ModerationAbuseKind = "moderation" | "image_moderation";

export type D1ModerationAbuseCounterOptions = {
  readonly db: D1Database;
  readonly now?: () => Date;
  readonly limit?: number;
  readonly kind?: ModerationAbuseKind;
  readonly onError?: (message: string, error: unknown) => void;
};

export class D1ModerationAbuseCounter implements ModerationAbuseCounter {
  private readonly now: () => Date;
  private readonly limit: number;
  private readonly kind: ModerationAbuseKind;
  private readonly onError: ((message: string, error: unknown) => void) | undefined;

  constructor(private readonly options: D1ModerationAbuseCounterOptions) {
    this.now = options.now ?? (() => new Date());
    this.limit = options.limit ?? MODERATION_DAILY_ATTEMPT_LIMIT;
    this.kind = options.kind ?? "moderation";
    this.onError = options.onError;
  }

  async isBlocked(scopes: readonly string[]): Promise<boolean> {
    if (scopes.length === 0) {
      return false;
    }

    try {
      const placeholders = scopes.map(() => "?").join(", ");
      const row = await this.options.db
        .prepare(
          `SELECT 1 AS blocked FROM ai_usage
           WHERE day = ? AND kind = '${this.kind}' AND scope IN (${placeholders}) AND count >= ?
           LIMIT 1`,
        )
        .bind(this.now().toISOString().slice(0, 10), ...scopes, this.limit)
        .first<{ blocked: number }>();

      return row !== null;
    } catch (error) {
      this.report("moderation-abuse: check failed", error);

      return false;
    }
  }

  async record(scopes: readonly string[]): Promise<void> {
    if (scopes.length === 0) {
      return;
    }

    const day = this.now().toISOString().slice(0, 10);
    const increment = `INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)
VALUES (?, ?, '${this.kind}', 1, 0)
ON CONFLICT(day, scope, kind) DO UPDATE SET count = count + 1`;

    for (const scope of scopes) {
      try {
        await this.options.db.prepare(increment).bind(day, scope).run();
      } catch (error) {
        this.report("moderation-abuse: record failed", error);
      }
    }
  }

  private report(message: string, error: unknown): void {
    if (this.onError !== undefined) {
      this.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}
