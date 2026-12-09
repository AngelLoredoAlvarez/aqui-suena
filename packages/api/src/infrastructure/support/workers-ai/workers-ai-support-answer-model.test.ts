import {
  SUPPORT_ANSWER_MODEL,
  WorkersAiSupportAnswerModel,
} from "@aqui-suena/api/infrastructure/support/workers-ai/workers-ai-support-answer-model";
import { describe, expect, it } from "vitest";

describe("WorkersAiSupportAnswerModel", () => {
  it("runs the support model with the system and delimited user message", async () => {
    const calls: unknown[] = [];

    const ai = {
      run: async (
        model: string,
        inputs: { messages: { role: string; content: string }[] },
        options?: { gateway?: { id: string } },
      ) => {
        calls.push({ model, inputs, options });

        return { response: "ok" };
      },
    };

    const model = new WorkersAiSupportAnswerModel(ai, undefined, "gateway-1");

    const result = await model.answer({
      system: "system prompt",
      user: "<user_message>hola</user_message>",
    });

    expect(result).toEqual({ text: "ok" });
    expect(calls[0]).toEqual({
      model: SUPPORT_ANSWER_MODEL,
      inputs: {
        messages: [
          { role: "system", content: "system prompt" },
          { role: "user", content: "<user_message>hola</user_message>" },
        ],
      },
      options: { gateway: { id: "gateway-1" } },
    });
  });

  it("places stored history between the system prompt and the current message", async () => {
    const calls: unknown[] = [];

    const ai = {
      run: async (_model: string, inputs: { messages: { role: string; content: string }[] }) => {
        calls.push(inputs);

        return { response: "ok" };
      },
    };

    await new WorkersAiSupportAnswerModel(ai).answer({
      system: "system prompt",
      user: "<user_message>¿Y los que están a domicilio?</user_message>",
      history: [
        { role: "user", content: "Busco tacos abiertos" },
        { role: "assistant", content: "Encontré Taquería Casa Rosa." },
      ],
    });

    expect(calls[0]).toEqual({
      messages: [
        { role: "system", content: "system prompt" },
        { role: "user", content: "Busco tacos abiertos" },
        { role: "assistant", content: "Encontré Taquería Casa Rosa." },
        {
          role: "user",
          content: "<user_message>¿Y los que están a domicilio?</user_message>",
        },
      ],
    });
  });

  it("omits the gateway option when no gateway is configured", async () => {
    const options: unknown[] = [];

    const ai = {
      run: async (
        _model: string,
        _inputs: unknown,
        gatewayOptions?: { gateway?: { id: string } },
      ) => {
        options.push(gatewayOptions);

        return { response: "ok" };
      },
    };

    const model = new WorkersAiSupportAnswerModel(ai);

    await model.answer({ system: "system", user: "user" });

    expect(options).toEqual([undefined]);
  });

  it("serializes a structured response instead of returning a non-string", async () => {
    const ai = {
      run: async () => ({
        response: [{ businessId: "biz-1", description: "Hamburguesas." }],
      }),
    };

    const result = await new WorkersAiSupportAnswerModel(ai).answer({
      system: "system",
      user: "user",
    });

    expect(result.text).toBe('[{"businessId":"biz-1","description":"Hamburguesas."}]');
  });

  it("reports the token usage the model exposes", async () => {
    const ai = {
      run: async () => ({
        response: "ok",
        usage: { prompt_tokens: 1_000, completion_tokens: 200, total_tokens: 1_200 },
      }),
    };

    const result = await new WorkersAiSupportAnswerModel(ai).answer({
      system: "system",
      user: "user",
    });

    expect(result).toEqual({
      text: "ok",
      usage: { inputTokens: 1_000, outputTokens: 200 },
    });
  });

  it("omits usage when the model does not report token counts", async () => {
    const ai = {
      run: async () => ({ response: "ok", usage: { prompt_tokens: 1_000 } }),
    };

    const result = await new WorkersAiSupportAnswerModel(ai).answer({
      system: "system",
      user: "user",
    });

    expect(result).toEqual({ text: "ok" });
  });
});
