import { WorkersAiMediaEmbeddingModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-media-embedding-model";
import { describe, expect, it } from "vitest";

const vector = Array.from({ length: 768 }, () => 0.25);

type EmbeddingCall = {
  model: string;
  inputs: unknown;
  options?: { gateway?: { id: string } };
};

type MessageContent = {
  type: string;
  text?: string;
  image_url?: { url: string };
};

type MessagesInput = {
  messages: { role: string; content: MessageContent[] }[][];
};

function fakeBinding(embedding: number[] = vector) {
  const calls: EmbeddingCall[] = [];
  const ai = {
    async run(model: string, inputs: unknown, options?: { gateway?: { id: string } }) {
      calls.push({ model, inputs, options });
      return { data: [{ embedding }] };
    },
  };

  return { ai, calls };
}

describe("WorkersAiMediaEmbeddingModel", () => {
  it("embeds a document with its title, text and image in one vector", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaEmbeddingModel(ai, "@cf/google/embeddinggemma-2", "gateway-1");

    const result = await model.embedDocument({
      title: "Casa Rosa",
      text: "Plomería y fugas de agua",
      image: { bytes: new Uint8Array([1, 2, 3]), mime: "image/png" },
    });

    const call = calls[0];
    const input = call?.inputs as MessagesInput;

    expect(call?.model).toBe("@cf/google/embeddinggemma-2");
    expect(call?.options).toEqual({ gateway: { id: "gateway-1" } });
    expect(input.messages[0]?.[0]?.role).toBe("user");
    expect(input.messages[0]?.[0]?.content[0]).toEqual({
      type: "text",
      text: "title: Casa Rosa | text: Plomería y fugas de agua",
    });
    expect(input.messages[0]?.[0]?.content[1]).toEqual({
      type: "image_url",
      image_url: { url: "data:image/png;base64,AQID" },
    });
    expect(result).toHaveLength(768);
  });

  it("embeds a text-only document without an image part", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaEmbeddingModel(ai, "@cf/google/embeddinggemma-2");

    await model.embedDocument({ title: "Casa Rosa", text: "Plomería" });

    const input = calls[0]?.inputs as MessagesInput;

    expect(input.messages[0]?.[0]?.content).toHaveLength(1);
    expect(calls[0]?.options).toBeUndefined();
  });

  it("embeds a query with the search task prefix", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaEmbeddingModel(ai, "@cf/google/embeddinggemma-2");

    const result = await model.embedQuery("algo para cenar");

    expect(calls[0]?.inputs).toEqual({
      input: ["task: search result | query: algo para cenar"],
    });
    expect(result).toHaveLength(768);
  });

  it("embeds a transient listener image without a text prefix", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaEmbeddingModel(ai, "@cf/google/embeddinggemma-2", "gw-2");

    const result = await model.embedImage({
      bytes: new Uint8Array([1, 2, 3]),
      mime: "image/jpeg",
    });

    const input = calls[0]?.inputs as MessagesInput;
    const content = input.messages[0]?.[0]?.content ?? [];

    expect(calls[0]?.model).toBe("@cf/google/embeddinggemma-2");
    expect(calls[0]?.options).toEqual({ gateway: { id: "gw-2" } });
    expect(content).toEqual([
      { type: "image_url", image_url: { url: "data:image/jpeg;base64,AQID" } },
    ]);
    expect(result).toHaveLength(768);
  });
});
