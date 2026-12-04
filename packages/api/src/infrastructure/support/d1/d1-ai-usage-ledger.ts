import type {
  AiUsageCountReserveInput,
  AiUsageLedger,
  AiUsageReservation,
  AiUsageReserveInput,
} from "@aqui-suena/api/domain/support/budget/ai-usage";

/**
 * One statement checks both limits and updates the counter, so concurrent
 * reservations cannot overshoot; no returned row means the call is blocked.
 */
const RESERVE = `INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)
SELECT ?, ?, ?, 1, ?
WHERE (? IS NULL
  OR (SELECT COALESCE(SUM(neuron_estimate), 0) FROM ai_usage WHERE day = ?) + ? <= ?)
  AND (SELECT COALESCE(SUM(neuron_estimate), 0) FROM ai_usage WHERE day >= ?) + ? <= ?
ON CONFLICT(day, scope, kind) DO UPDATE SET
  count = count + 1,
  neuron_estimate = neuron_estimate + excluded.neuron_estimate
WHERE (? IS NULL
  OR (SELECT COALESCE(SUM(neuron_estimate), 0) FROM ai_usage WHERE day = ?) + excluded.neuron_estimate <= ?)
  AND (SELECT COALESCE(SUM(neuron_estimate), 0) FROM ai_usage WHERE day >= ?) + excluded.neuron_estimate <= ?
RETURNING neuron_estimate`;

const SETTLE = `UPDATE ai_usage
SET neuron_estimate = MAX(0, neuron_estimate - ? + ?)
WHERE day = ? AND scope = ? AND kind = ?`;

const RESERVE_COUNT = `INSERT INTO ai_usage (day, scope, kind, count, neuron_estimate)
SELECT ?, ?, ?, 1, 0
WHERE ? >= 1
ON CONFLICT(day, scope, kind) DO UPDATE SET
  count = count + 1
WHERE count + 1 <= ?
RETURNING count`;

export class D1AiUsageLedger implements AiUsageLedger {
  constructor(private readonly db: D1Database) {}

  async reserve(input: AiUsageReserveInput): Promise<AiUsageReservation | null> {
    const monthStart = `${input.day.slice(0, 8)}01`;
    const daily = input.limits.dailyNeurons;
    const monthly = input.limits.monthlyNeurons;

    const row = await this.db
      .prepare(RESERVE)
      .bind(
        input.day,
        input.scope,
        input.kind,
        input.neurons,
        daily,
        input.day,
        input.neurons,
        daily,
        monthStart,
        input.neurons,
        monthly,
        daily,
        input.day,
        daily,
        monthStart,
        monthly,
      )
      .first<{ neuron_estimate: number }>();

    if (row === null) {
      return null;
    }

    return {
      day: input.day,
      scope: input.scope,
      kind: input.kind,
      neurons: input.neurons,
    };
  }

  async settle(reservation: AiUsageReservation, actualNeurons: number): Promise<void> {
    await this.db
      .prepare(SETTLE)
      .bind(
        reservation.neurons,
        actualNeurons,
        reservation.day,
        reservation.scope,
        reservation.kind,
      )
      .run();
  }

  async reserveCount(input: AiUsageCountReserveInput): Promise<boolean> {
    const row = await this.db
      .prepare(RESERVE_COUNT)
      .bind(input.day, input.scope, input.kind, input.limit, input.limit)
      .first<{ count: number }>();

    return row !== null;
  }
}
