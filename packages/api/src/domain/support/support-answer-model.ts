export type SupportAnswerModelInput = {
  readonly system: string;
  readonly user: string;
};

export type SupportAnswerUsage = {
  readonly inputTokens: number;
  readonly outputTokens: number;
};

export type SupportAnswerModelResult = {
  readonly text: string;
  readonly usage?: SupportAnswerUsage;
};

export interface SupportAnswerModel {
  answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult>;
}
