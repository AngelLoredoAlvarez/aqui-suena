export type SupportAnswerModelInput = {
  readonly system: string;
  readonly user: string;
};

export interface SupportAnswerModel {
  answer(input: SupportAnswerModelInput): Promise<string>;
}
