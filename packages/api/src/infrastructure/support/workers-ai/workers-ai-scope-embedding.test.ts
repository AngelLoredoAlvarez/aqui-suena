import { WorkersAiScopeEmbedding } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-scope-embedding";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it } from "vitest";

type EmbeddingCall = {
  model: string;
  inputs: unknown;
  options?: { gateway?: { id: string } };
};

function fakeBinding(vectors: number[][]) {
  const calls: EmbeddingCall[] = [];
  const ai = {
    async run(model: string, inputs: unknown, options?: { gateway?: { id: string } }) {
      calls.push({ model, inputs, options });
      return { data: vectors.map((embedding) => ({ embedding })) };
    },
  };

  return { ai, calls };
}

describe("WorkersAiScopeEmbedding", () => {
  it("embeds texts with the search task prefix", async () => {
    const { ai, calls } = fakeBinding([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
    const model = new WorkersAiScopeEmbedding(ai, "@cf/baai/bge-m3");

    const result = await model.embed(["hola", "mundo"]);

    expect(calls[0]?.model).toBe("@cf/baai/bge-m3");
    expect(calls[0]?.inputs).toEqual({
      input: ["task: search result | query: hola", "task: search result | query: mundo"],
    });
    expect(calls[0]?.options).toBeUndefined();
    expect(result).toEqual([
      [0.1, 0.2],
      [0.3, 0.4],
    ]);
  });

  it("forwards the gateway id when configured", async () => {
    const { ai, calls } = fakeBinding([[0.5]]);
    const model = new WorkersAiScopeEmbedding(ai, "@cf/baai/bge-m3", "gateway-1");

    await model.embed(["uno"]);

    expect(calls[0]?.options).toEqual({ gateway: { id: "gateway-1" } });
  });

  it("rejects a short response with a data integrity error", async () => {
    const { ai } = fakeBinding([[0.1]]);
    const model = new WorkersAiScopeEmbedding(ai, "@cf/baai/bge-m3");

    await expect(model.embed(["uno", "dos"])).rejects.toBeInstanceOf(DataIntegrityError);
  });

  it("rejects an empty vector with a data integrity error", async () => {
    const { ai } = fakeBinding([[]]);
    const model = new WorkersAiScopeEmbedding(ai, "@cf/baai/bge-m3");

    await expect(model.embed(["uno"])).rejects.toBeInstanceOf(DataIntegrityError);
  });
});
