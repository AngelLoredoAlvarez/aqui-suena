import type {
  SupportAnswerModel,
  SupportAnswerModelInput,
  SupportAnswerModelResult,
} from "@aqui-suena/api/domain/support/answer/support-answer-model";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/workers-ai/ai-gateway-options";

export const SUPPORT_ANSWER_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

type AiTokenUsage = {
  readonly prompt_tokens?: number;
  readonly completion_tokens?: number;
  readonly total_tokens?: number;
};

export interface AiSupportBinding {
  run(
    model: string,
    inputs: { messages: { role: string; content: string }[] },
    options?: { gateway?: { id: string } },
  ): Promise<{ response: unknown; usage?: AiTokenUsage }>;
}

export class WorkersAiSupportAnswerModel implements SupportAnswerModel {
  constructor(
    private readonly ai: AiSupportBinding,
    private readonly model = SUPPORT_ANSWER_MODEL,
    private readonly gatewayId?: string,
  ) {}

  async answer(input: SupportAnswerModelInput): Promise<SupportAnswerModelResult> {
    const result = await this.ai.run(
      this.model,
      {
        messages: [
          { role: "system", content: input.system },
          ...(input.history ?? []),
          { role: "user", content: input.user },
        ],
      },
      aiGatewayOptions(this.gatewayId),
    );

    const usage =
      typeof result.usage?.prompt_tokens === "number" &&
      typeof result.usage.completion_tokens === "number"
        ? {
            inputTokens: result.usage.prompt_tokens,
            outputTokens: result.usage.completion_tokens,
          }
        : undefined;

    const text =
      typeof result.response === "string" ? result.response : JSON.stringify(result.response);

    return usage === undefined ? { text } : { text, usage };
  }
}
