import type { MediaEmbeddingImage } from "@aqui-suena/api/domain/support/media/media-embedding";

export interface MediaVisionModel {
  readonly model: string;
  extractText(image: MediaEmbeddingImage): Promise<string>;
  caption(image: MediaEmbeddingImage): Promise<string>;
  describe(image: MediaEmbeddingImage): Promise<string>;
}
