import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import { mediaImageDataUri } from "@aqui-suena/api/domain/support/media/media-embedding";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/workers-ai/ai-gateway-options";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

export interface AiMediaEmbeddingBinding {
  run(
    model: string,
    inputs: unknown,
    options?: { gateway?: { id: string } },
  ): Promise<{ data: { embedding: number[] }[] }>;
}

type TextContent = { type: "text"; text: string };
type ImageContent = { type: "image_url"; image_url: { url: string } };

function documentContent(input: MediaDocumentEmbeddingInput): (TextContent | ImageContent)[] {
  const content: (TextContent | ImageContent)[] = [
    { type: "text", text: `title: ${input.title} | text: ${input.text}` },
  ];

  if (input.image !== undefined) {
    content.push({ type: "image_url", image_url: { url: mediaImageDataUri(input.image) } });
  }

  return content;
}

function imageContent(image: MediaEmbeddingImage): (TextContent | ImageContent)[] {
  return [{ type: "image_url", image_url: { url: mediaImageDataUri(image) } }];
}

export class WorkersAiMediaEmbeddingModel implements MediaEmbeddingModel {
  constructor(
    private readonly ai: AiMediaEmbeddingBinding,
    readonly model: string,
    private readonly gatewayId?: string,
  ) {}

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    const result = await this.ai.run(
      this.model,
      {
        messages: [[{ role: "user", content: documentContent(input) }]],
      },
      aiGatewayOptions(this.gatewayId),
    );

    return this.embedding(result);
  }

  async embedQuery(text: string): Promise<number[]> {
    const result = await this.ai.run(
      this.model,
      { input: [`task: search result | query: ${text}`] },
      aiGatewayOptions(this.gatewayId),
    );

    return this.embedding(result);
  }

  async embedImage(image: MediaEmbeddingImage): Promise<number[]> {
    const result = await this.ai.run(
      this.model,
      {
        messages: [[{ role: "user", content: imageContent(image) }]],
      },
      aiGatewayOptions(this.gatewayId),
    );

    return this.embedding(result);
  }

  private embedding(result: { data: { embedding: number[] }[] }): number[] {
    const embedding = result.data[0]?.embedding;

    if (embedding === undefined) {
      throw new DataIntegrityError("embedding", "empty model response");
    }

    return embedding;
  }
}
