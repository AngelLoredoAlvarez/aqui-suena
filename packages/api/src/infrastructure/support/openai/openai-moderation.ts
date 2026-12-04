import { mediaImageDataUri } from "@aqui-suena/api/domain/support/media/media-embedding";
import {
  blockedCategories,
  type ImageModeration,
  type ModerationCategory,
  type ModerationDecision,
  type TextModeration,
} from "@aqui-suena/api/domain/support/moderation/support-moderation";

export type ModerationFetch = (url: string, init: RequestInit) => Promise<Response>;

export const OPENAI_MODERATION_URL = "https://api.openai.com/v1/moderations";
export const OPENAI_MODERATION_MODEL = "omni-moderation-latest";

const PROVIDER_CATEGORIES: Readonly<Record<string, ModerationCategory>> = {
  sexual: "sexual",
  "sexual/minors": "sexual_minors",
  hate: "hate",
  "hate/threatening": "hate_threatening",
  harassment: "harassment",
  "harassment/threatening": "harassment_threatening",
  "self-harm": "self_harm",
  "self-harm/intent": "self_harm_intent",
  "self-harm/instructions": "self_harm_instructions",
  violence: "violence",
  "violence/graphic": "violence_graphic",
  illicit: "illicit",
  "illicit/violent": "illicit_violent",
};

type ModerationResponse = {
  results?: {
    flagged?: boolean;
    categories?: Record<string, boolean>;
  }[];
};

export type OpenAiModerationOptions = {
  readonly apiKey: string;
  readonly fetch?: ModerationFetch;
  readonly baseUrl?: string;
  readonly onError?: (message: string, error: unknown) => void;
};

export class OpenAiModeration {
  private readonly apiKey: string;
  private readonly fetchImpl: ModerationFetch;
  private readonly url: string;
  private readonly onError: ((message: string, error: unknown) => void) | undefined;

  constructor(options: OpenAiModerationOptions) {
    this.apiKey = options.apiKey;
    this.fetchImpl = options.fetch ?? ((url, init) => fetch(url, init));
    this.url = options.baseUrl ?? OPENAI_MODERATION_URL;
    this.onError = options.onError;
  }

  async check(text: string): Promise<ModerationDecision> {
    try {
      return this.decision(await this.moderate({ model: OPENAI_MODERATION_MODEL, input: text }));
    } catch (error) {
      this.report("openai-moderation: text moderation failed", error);

      return { allowed: true };
    }
  }

  async checkImage(image: {
    readonly bytes: Uint8Array;
    readonly mime: string;
  }): Promise<ModerationDecision> {
    try {
      return this.decision(
        await this.moderate({
          model: OPENAI_MODERATION_MODEL,
          input: [{ type: "image_url", image_url: { url: mediaImageDataUri(image) } }],
        }),
      );
    } catch (error) {
      this.report("openai-moderation: image moderation failed", error);

      return { allowed: false, categories: [] };
    }
  }

  private async moderate(body: unknown) {
    const response = await this.fetchImpl(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      throw new Error(`moderation provider answered ${response.status}`);
    }

    return (await response.json()) as ModerationResponse;
  }

  private decision(response: ModerationResponse): ModerationDecision {
    const result = response.results?.[0];

    if (result === undefined) {
      throw new Error("moderation provider returned no results");
    }

    const categories = Object.entries(result.categories ?? {})
      .filter(([, flagged]) => flagged)
      .map(([key]) => PROVIDER_CATEGORIES[key])
      .filter((category): category is ModerationCategory => category !== undefined);
    const blocked = blockedCategories(categories);

    return blocked.length > 0 ? { allowed: false, categories: blocked } : { allowed: true };
  }

  private report(message: string, error: unknown): void {
    if (this.onError !== undefined) {
      this.onError(message, error);

      return;
    }

    console.error(message, error);
  }
}

export class OpenAiTextModeration implements TextModeration {
  constructor(private readonly client: OpenAiModeration) {}

  check(text: string): Promise<ModerationDecision> {
    return this.client.check(text);
  }
}

export class OpenAiImageModeration implements ImageModeration {
  constructor(private readonly client: OpenAiModeration) {}

  check(image: { readonly bytes: Uint8Array; readonly mime: string }): Promise<ModerationDecision> {
    return this.client.checkImage(image);
  }
}
