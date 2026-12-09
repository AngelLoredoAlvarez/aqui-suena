export interface MediaInsightReingestSource {
  listPublic(limit: number): Promise<string[]>;
  countPublic(): Promise<number>;
}
