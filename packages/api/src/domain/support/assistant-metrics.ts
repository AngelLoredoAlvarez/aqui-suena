export type AssistantMetricKind = "impression" | "citation" | "click";
export type AssistantMetricChannel = "organic" | "highlighted";

export type AssistantMetricEvent = {
  readonly businessId: string;
  readonly mediaId: string | null;
  readonly kind: AssistantMetricKind;
  readonly channel: AssistantMetricChannel;
};

export interface AssistantMetrics {
  record(events: readonly AssistantMetricEvent[]): Promise<void>;
}
