import type { ScopeEmbedding } from "@aqui-suena/api/domain/support/scope/support-scope-gate";
import { aiGatewayOptions } from "@aqui-suena/api/infrastructure/support/workers-ai/ai-gateway-options";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";

export interface AiScopeEmbeddingBinding {
  run(
    model: string,
    inputs: { input: string[] },
    options?: { gateway?: { id: string } },
  ): Promise<{ data: { embedding: number[] }[] }>;
}

export class WorkersAiScopeEmbedding implements ScopeEmbedding {
  constructor(
    private readonly ai: AiScopeEmbeddingBinding,
    private readonly model: string,
    private readonly gatewayId?: string,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    const result = await this.ai.run(
      this.model,
      { input: texts.map((text) => `task: search result | query: ${text}`) },
      aiGatewayOptions(this.gatewayId),
    );

    const vectors = result.data.map((row) => row.embedding);

    if (vectors.length !== texts.length || vectors.some((vector) => vector.length === 0)) {
      throw new DataIntegrityError("embedding", "empty model response");
    }

    return vectors;
  }
}
