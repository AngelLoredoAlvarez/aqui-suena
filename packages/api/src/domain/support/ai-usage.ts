export const AI_USAGE_KINDS = ["chat", "ocr", "caption", "vision", "embedding"] as const;

export type AiUsageKind = (typeof AI_USAGE_KINDS)[number];

export type AiUsageLimits = {
  readonly dailyNeurons: number | null;
  readonly monthlyNeurons: number;
};

export type AiUsageReservation = {
  readonly day: string;
  readonly scope: string;
  readonly kind: AiUsageKind;
  readonly neurons: number;
};

export type AiUsageReserveInput = AiUsageReservation & {
  readonly limits: AiUsageLimits;
};

export type AiUsageCountReserveInput = {
  readonly day: string;
  readonly scope: string;
  readonly kind: AiUsageKind;
  readonly limit: number;
};

export interface AiUsageLedger {
  reserve(input: AiUsageReserveInput): Promise<AiUsageReservation | null>;
  reserveCount(input: AiUsageCountReserveInput): Promise<boolean>;
  settle(reservation: AiUsageReservation, actualNeurons: number): Promise<void>;
}
