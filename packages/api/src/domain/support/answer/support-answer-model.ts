export type SupportAnswerModelMessage = {
  readonly role: "user" | "assistant";
  readonly content: string;
};

export type SupportAnswerModelInput = {
  readonly system: string;
  readonly user: string;
  readonly history?: readonly SupportAnswerModelMessage[];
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
