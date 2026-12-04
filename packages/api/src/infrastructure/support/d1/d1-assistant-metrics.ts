import type {
  AssistantMetricEvent,
  AssistantMetrics,
} from "@aqui-suena/api/domain/support/answer/assistant-metrics";
import { toEpoch } from "@aqui-suena/api/infrastructure/d1/d1-epoch";

const UPSERT = `INSERT INTO assistant_stats (day, business_id, kind, channel, count, updated_at)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(day, business_id, kind, channel) DO UPDATE SET
  count = count + excluded.count,
  updated_at = excluded.updated_at`;

type Counter = {
  readonly businessId: string;
  readonly kind: string;
  readonly channel: string;
  count: number;
};

export class D1AssistantMetrics implements AssistantMetrics {
  constructor(
    private readonly db: D1Database,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async record(events: readonly AssistantMetricEvent[]): Promise<void> {
    if (events.length === 0) {
      return;
    }

    const now = this.now();
    const day = now.toISOString().slice(0, 10);
    const updatedAt = toEpoch(now);
    const counters = new Map<string, Counter>();

    for (const event of events) {
      const key = `${event.businessId}\0${event.kind}\0${event.channel}`;
      const current = counters.get(key);

      if (current === undefined) {
        counters.set(key, {
          businessId: event.businessId,
          kind: event.kind,
          channel: event.channel,
          count: 1,
        });
      } else {
        current.count += 1;
      }
    }

    for (const counter of counters.values()) {
      await this.db
        .prepare(UPSERT)
        .bind(day, counter.businessId, counter.kind, counter.channel, counter.count, updatedAt)
        .run();
    }
  }
}
