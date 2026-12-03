import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media-vision";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/ai-gateway-options";

export interface AiMediaVisionBinding {
  run(
    model: string,
    inputs: unknown,
    options?: { gateway?: { id: string } },
  ): Promise<{ answer?: string; caption?: string }>;
}

const OCR_QUESTION =
  "Read and transcribe all visible text in this image. Include the business name, offers, prices, phone, address and schedule exactly as shown. Do not infer, translate or invent missing fields. Return only the text.";

export class WorkersAiMediaVisionModel implements MediaVisionModel {
  constructor(
    private readonly ai: AiMediaVisionBinding,
    readonly model: string,
    private readonly gatewayId?: string,
  ) {}

  async extractText(imageUrl: string): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        task: "query",
        image: imageUrl,
        question: OCR_QUESTION,
        temperature: 0.1,
        max_tokens: 1024,
      },
      aiGatewayOptions(this.gatewayId),
    );

    return result.answer ?? "";
  }

  async caption(imageUrl: string): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        task: "caption",
        image: imageUrl,
        caption_length: "short",
      },
      aiGatewayOptions(this.gatewayId),
    );

    return result.caption ?? "";
  }
}
