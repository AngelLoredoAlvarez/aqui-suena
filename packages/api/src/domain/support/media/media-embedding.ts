export type MediaEmbeddingImage = {
  bytes: Uint8Array;
  mime: string;
};

export type MediaDocumentEmbeddingInput = {
  title: string;
  text: string;
  image?: MediaEmbeddingImage;
};

export function mediaImageDataUri(image: MediaEmbeddingImage): string {
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < image.bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...image.bytes.subarray(index, index + chunkSize));
  }

  return `data:${image.mime};base64,${btoa(binary)}`;
}

export interface MediaEmbeddingModel {
  readonly model: string;
  embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]>;
  embedQuery(text: string): Promise<number[]>;
  embedImage(image: MediaEmbeddingImage): Promise<number[]>;
}
