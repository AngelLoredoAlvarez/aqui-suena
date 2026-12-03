import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
} from "@aqui-suena/api/domain/support/support-answer-model";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/ai-gateway-options";

export const SUPPORT_ANSWER_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

export interface AiSupportBinding {
  run(
    model: string,
    inputs: { messages: { role: string; content: string }[] },
    options?: { gateway?: { id: string } },
  ): Promise<{ response: string }>;
}

export class WorkersAiSupportAnswerModel implements SupportAnswerModel {
  constructor(
    private readonly ai: AiSupportBinding,
    private readonly model = SUPPORT_ANSWER_MODEL,
    private readonly gatewayId?: string,
  ) {}

  async answer(input: SupportAnswerModelInput): Promise<string> {
    const result = await this.ai.run(
      this.model,
      {
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
      },
      aiGatewayOptions(this.gatewayId),
    );

    return result.response;
  }
}
