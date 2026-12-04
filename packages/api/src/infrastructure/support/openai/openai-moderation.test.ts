import {
  type ModerationFetch,
  OpenAiModeration,
} from "@aqui-suena/api/infrastructure/support/openai/openai-moderation";
import { describe, expect, it } from "vitest";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function provider(categories: Record<string, boolean>, flagged = false) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl: ModerationFetch = async (url, init) => {
    calls.push({ url, init });

    return jsonResponse({ results: [{ flagged, categories }] });
  };

  return { calls, fetchImpl };
}

describe("OpenAiModeration text", () => {
  it("allows clean text and sends the expected request", async () => {
    const { calls, fetchImpl } = provider({ sexual: false, harassment: false });
    const moderation = new OpenAiModeration({ apiKey: "secret", fetch: fetchImpl });

    await expect(moderation.check("hola")).resolves.toEqual({ allowed: true });

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://api.openai.com/v1/moderations");
    expect(calls[0]?.init.method).toBe("POST");
    expect((calls[0]?.init.headers as Record<string, string> | undefined)?.Authorization).toBe(
      "Bearer secret",
    );
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      model: "omni-moderation-latest",
      input: "hola",
    });
  });

  it("blocks the configured categories", async () => {
    const { fetchImpl } = provider(
      { sexual: true, "sexual/minors": true, harassment: true, violence: true },
      true,
    );

    const moderation = new OpenAiModeration({ apiKey: "secret", fetch: fetchImpl });

    await expect(moderation.check("texto")).resolves.toEqual({
      allowed: false,
      categories: ["sexual", "sexual_minors", "harassment"],
    });
  });

  it("allows a flagged non-blocking category such as violence", async () => {
    const { fetchImpl } = provider({ violence: true }, true);
    const moderation = new OpenAiModeration({ apiKey: "secret", fetch: fetchImpl });

    await expect(moderation.check("texto")).resolves.toEqual({ allowed: true });
  });

  it("fails open for text and reports the failure", async () => {
    const errors: string[] = [];

    const moderation = new OpenAiModeration({
      apiKey: "secret",
      fetch: async () => jsonResponse({ error: "down" }, 500),
      onError: (message) => errors.push(message),
    });

    await expect(moderation.check("hola")).resolves.toEqual({ allowed: true });
    expect(errors).toEqual(["openai-moderation: text moderation failed"]);
  });

  it("fails closed for images and reports the failure", async () => {
    const errors: string[] = [];

    const moderation = new OpenAiModeration({
      apiKey: "secret",
      fetch: async () => {
        throw new Error("network");
      },
      onError: (message) => errors.push(message),
    });

    await expect(
      moderation.checkImage({ bytes: new Uint8Array([1, 2, 3]), mime: "image/png" }),
    ).resolves.toEqual({ allowed: false, categories: [] });
    expect(errors).toEqual(["openai-moderation: image moderation failed"]);
  });
});

describe("OpenAiModeration images", () => {
  it("sends the image as a base64 data URL", async () => {
    const { calls, fetchImpl } = provider({ sexual: false });
    const moderation = new OpenAiModeration({ apiKey: "secret", fetch: fetchImpl });

    await moderation.checkImage({ bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" });

    const body = JSON.parse(String(calls[0]?.init.body)) as {
      model: string;
      input: { type: string; image_url: { url: string } }[];
    };

    expect(body.model).toBe("omni-moderation-latest");
    expect(body.input[0]?.type).toBe("image_url");
    expect(body.input[0]?.image_url.url).toBe("data:image/jpeg;base64,AQID");
  });

  it("blocks a flagged image", async () => {
    const { fetchImpl } = provider({ sexual: true }, true);
    const moderation = new OpenAiModeration({ apiKey: "secret", fetch: fetchImpl });

    await expect(
      moderation.checkImage({ bytes: new Uint8Array([1]), mime: "image/png" }),
    ).resolves.toEqual({ allowed: false, categories: ["sexual"] });
  });
});
