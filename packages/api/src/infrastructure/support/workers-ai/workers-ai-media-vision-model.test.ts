import type { MediaEmbeddingImage } from "@aqui-suena/api/domain/support/media/media-embedding";
import { WorkersAiMediaVisionModel } from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-media-vision-model";
import { describe, expect, it } from "vitest";

type VisionCall = {
  model: string;
  inputs: {
    task: string;
    image: string;
    question?: string;
    caption_length?: string;
    temperature?: number;
    max_tokens?: number;
    stream?: boolean;
  };
  options?: { gateway?: { id: string } };
};

const IMAGE: MediaEmbeddingImage = { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" };
const DATA_URI = "data:image/jpeg;base64,AQID";

function fakeBinding() {
  const calls: VisionCall[] = [];
  const ai = {
    async run(model: string, inputs: VisionCall["inputs"], options?: { gateway?: { id: string } }) {
      calls.push({ model, inputs, options });

      return inputs.task === "query"
        ? { answer: "2x1 en tacos al pastor, tel. 555-1234" }
        : { caption: "Un letrero con ofertas de tacos" };
    },
  };

  return { ai, calls };
}

describe("WorkersAiMediaVisionModel", () => {
  it("extracts visible flyer text from the image bytes with a bounded OCR prompt", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaVisionModel(ai, "@cf/moondream/moondream3.1-9B-A2B", "gw-1");

    const text = await model.extractText(IMAGE);

    expect(text).toBe("2x1 en tacos al pastor, tel. 555-1234");
    expect(calls[0]?.model).toBe("@cf/moondream/moondream3.1-9B-A2B");
    expect(calls[0]?.inputs.task).toBe("query");
    expect(calls[0]?.inputs.image).toBe(DATA_URI);
    expect(calls[0]?.inputs.question).toMatch(/visible text/i);
    expect(calls[0]?.inputs.question).toMatch(/do not infer/i);
    expect(calls[0]?.inputs.stream).toBe(false);
    expect(calls[0]?.options).toEqual({ gateway: { id: "gw-1" } });
  });

  it("captions an image from its bytes with the short caption task", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaVisionModel(ai, "@cf/moondream/moondream3.1-9B-A2B");

    const caption = await model.caption({ bytes: new Uint8Array([4, 5, 6]), mime: "image/png" });

    expect(caption).toBe("Un letrero con ofertas de tacos");
    expect(calls[0]?.inputs.task).toBe("caption");
    expect(calls[0]?.inputs.caption_length).toBe("short");
    expect(calls[0]?.inputs.stream).toBe(false);
    expect(calls[0]?.inputs.image).toBe("data:image/png;base64,BAUG");
    expect(calls[0]?.options).toBeUndefined();
  });

  it("returns an empty string when the model omits the answer or caption", async () => {
    const ai = {
      async run() {
        return {};
      },
    };
    const model = new WorkersAiMediaVisionModel(ai, "@cf/moondream/moondream3.1-9B-A2B");

    expect(await model.extractText(IMAGE)).toBe("");
    expect(await model.caption(IMAGE)).toBe("");
    expect(await model.describe(IMAGE)).toBe("");
  });

  it("accepts a typed result nested under result", async () => {
    const ai = {
      async run(_model: string, inputs: { task: string }) {
        return inputs.task === "query"
          ? { result: { answer: "nested answer" } }
          : { result: { caption: "nested caption" } };
      },
    };
    const model = new WorkersAiMediaVisionModel(ai, "@cf/moondream/moondream3.1-9B-A2B");

    expect(await model.extractText(IMAGE)).toBe("nested answer");
    expect(await model.caption(IMAGE)).toBe("nested caption");
  });

  it("describes a transient listener image for text retrieval", async () => {
    const { ai, calls } = fakeBinding();
    const model = new WorkersAiMediaVisionModel(ai, "@cf/moondream/moondream3.1-9B-A2B");

    const text = await model.describe(IMAGE);

    expect(text).toBe("2x1 en tacos al pastor, tel. 555-1234");
    expect(calls[0]?.inputs.task).toBe("query");
    expect(calls[0]?.inputs.image).toBe(DATA_URI);
    expect(calls[0]?.inputs.question).toMatch(/describe/i);
    expect(calls[0]?.inputs.question).toMatch(/do not identify people/i);
    expect(calls[0]?.inputs.temperature).toBe(0.1);
    expect(calls[0]?.inputs.max_tokens).toBe(200);
    expect(calls[0]?.inputs.stream).toBe(false);
  });
});
