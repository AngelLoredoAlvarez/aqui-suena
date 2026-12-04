import type { ScopeReason } from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import type { SupportScopeMetrics } from "@aqui-suena/api/domain/support/scope/support-scope-metrics";

const INCREMENT = `INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)
VALUES (?, ?, 'scope', 1, 0)
ON CONFLICT(day, scope, kind) DO UPDATE SET count = count + 1`;

export type D1SupportScopeMetricsOptions = {
  readonly db: D1Database;
  readonly now?: () => Date;
};

export class D1SupportScopeMetrics implements SupportScopeMetrics {
  private readonly now: () => Date;

  constructor(private readonly options: D1SupportScopeMetricsOptions) {
    this.now = options.now ?? (() => new Date());
  }

  async record(reason: ScopeReason): Promise<void> {
    await this.options.db
      .prepare(INCREMENT)
      .bind(this.now().toISOString().slice(0, 10), `rejection:${reason}`)
      .run();
  }
}
