import {
  type MediaEmbeddingImage,
  mediaImageDataUri,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/workers-ai/ai-gateway-options";

export interface AiMediaVisionBinding {
  run(
    model: string,
    inputs: unknown,
    options?: { gateway?: { id: string } },
  ): Promise<{
    answer?: string;
    caption?: string;
    result?: { answer?: string; caption?: string };
  }>;
}

const OCR_QUESTION =
  "Read and transcribe all visible text in this image. Include the business name, offers, prices, phone, address and schedule exactly as shown. Do not infer, translate or invent missing fields. Return only the text.";

const DESCRIBE_QUESTION =
  "Describe the product, service or business shown in this image in one short sentence and transcribe any visible business text such as the name, offers or products. Do not identify people, faces, plates or private addresses. Do not infer names, prices or locations that are not visible.";

function answerOf(result: { answer?: string; result?: { answer?: string } }): string {
  return result.answer ?? result.result?.answer ?? "";
}

function captionOf(result: { caption?: string; result?: { caption?: string } }): string {
  return result.caption ?? result.result?.caption ?? "";
}

export class WorkersAiMediaVisionModel implements MediaVisionModel {
  constructor(
    private readonly ai: AiMediaVisionBinding,
    readonly model: string,
    private readonly gatewayId?: string,
  ) {}

  async extractText(image: MediaEmbeddingImage): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        task: "query",
        image: mediaImageDataUri(image),
        question: OCR_QUESTION,
        temperature: 0.1,
        max_tokens: 1024,
        stream: false,
      },
      aiGatewayOptions(this.gatewayId),
    );

    return answerOf(result);
  }

  async caption(image: MediaEmbeddingImage): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        task: "caption",
        image: mediaImageDataUri(image),
        caption_length: "short",
        stream: false,
      },
      aiGatewayOptions(this.gatewayId),
    );

    return captionOf(result);
  }

  async describe(image: MediaEmbeddingImage): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        task: "query",
        image: mediaImageDataUri(image),
        question: DESCRIBE_QUESTION,
        temperature: 0.1,
        max_tokens: 200,
        stream: false,
      },
      aiGatewayOptions(this.gatewayId),
    );

    return answerOf(result);
  }
}
