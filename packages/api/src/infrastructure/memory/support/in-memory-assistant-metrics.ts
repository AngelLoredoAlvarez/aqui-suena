import type {
  AssistantMetricEvent,
  AssistantMetrics,
} from "@aqui-suena/api/domain/support/answer/assistant-metrics";

export class InMemoryAssistantMetrics implements AssistantMetrics {
  readonly events: AssistantMetricEvent[] = [];

  async record(events: readonly AssistantMetricEvent[]): Promise<void> {
    this.events.push(...events);
  }
}
