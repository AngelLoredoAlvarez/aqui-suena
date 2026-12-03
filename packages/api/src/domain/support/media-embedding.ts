export type MediaEmbeddingImage = {
  bytes: Uint8Array;
  mime: string;
};

export type MediaDocumentEmbeddingInput = {
  title: string;
  text: string;
  image?: MediaEmbeddingImage;
};

export interface MediaEmbeddingModel {
  readonly model: string;
  embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]>;
  embedQuery(text: string): Promise<number[]>;
}
