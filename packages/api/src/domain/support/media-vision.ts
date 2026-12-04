export interface MediaVisionModel {
  readonly model: string;
  extractText(imageUrl: string): Promise<string>;
  caption(imageUrl: string): Promise<string>;
  describe(imageUrl: string): Promise<string>;
}
