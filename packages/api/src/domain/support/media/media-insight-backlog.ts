export type MediaInsightBackfillCandidate = {
  readonly mediaId: string;
  readonly businessId: string;
  readonly accountId: string;
};

export interface MediaInsightBacklog {
  listMissing(limit: number): Promise<MediaInsightBackfillCandidate[]>;
  countMissing(): Promise<number>;
}
