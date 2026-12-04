import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Media } from "@aqui-suena/api/domain/media/media";
import type { StoredObjectContent } from "@aqui-suena/api/domain/media/storage";
import { AiBudgetExceededError } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type { MediaEmbeddingImage } from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaInsight } from "@aqui-suena/api/domain/support/media/media-insight";
import {
  DescribeMediaImage,
  MAX_MEDIA_CAPTION_LENGTH,
} from "@aqui-suena/api/domain/support/media/use-cases/describe-media-image";
import { describe, expect, it } from "vitest";

const business: Business = {
  id: "biz-1",
  accountId: "acc-1",
  name: "Plomería Ruiz",
  category: "trades",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  phone: null,
  email: null,
  address: null,
  timezone: "America/Mexico_City",
  delivery: false,
  hiddenAt: null,
  retainedUntil: null,
  createdAt: new Date("2026-12-01T10:00:00Z"),
  updatedAt: new Date("2026-12-01T10:00:00Z"),
};

const media: Media = {
  id: "med-1",
  ownerId: "acc-1",
  businessId: business.id,
  kind: "product-photo",
  r2Key: "media/v1/med-1.jpg",
  mime: "image/jpeg",
  size: 10,
  createdAt: new Date("2026-12-03T10:00:00Z"),
};

function insight(overrides: Partial<MediaInsight> = {}): MediaInsight {
  return {
    id: "ins-1",
    mediaId: media.id,
    businessId: business.id,
    photoId: "pho-1",
    flyerId: null,
    kind: "work",
    visibility: "public",
    ocrText: null,
    caption: null,
    document: "Plomería Ruiz | work | reparación de fuga",
    embedding: Array.from({ length: 768 }, () => 0.25),
    embeddingModel: "@cf/google/embeddinggemma-2",
    contentHash: "hash-1",
    status: "ready",
    error: null,
    attempts: 1,
    createdAt: new Date("2026-12-03T10:00:00Z"),
    updatedAt: new Date("2026-12-03T10:00:00Z"),
    ...overrides,
  };
}

class FakeInsights {
  readonly updates: { mediaId: string; caption: string }[] = [];

  constructor(public current: MediaInsight | null) {}

  async findByMediaId(): Promise<MediaInsight | null> {
    return this.current;
  }

  async updateCaption(mediaId: string, caption: string): Promise<MediaInsight | null> {
    this.updates.push({ mediaId, caption });

    if (this.current === null) {
      return null;
    }

    this.current = { ...this.current, caption };

    return this.current;
  }
}

const OBJECT: StoredObjectContent = {
  key: "media/v1/med-1.jpg",
  size: 3,
  contentType: "image/jpeg",
  bytes: new Uint8Array([7, 8, 9]),
};

class FakeVision {
  readonly calls: MediaEmbeddingImage[] = [];
  text = "Un plomero reparando una tubería.";
  error: Error | null = null;

  async caption(image: MediaEmbeddingImage): Promise<string> {
    this.calls.push(image);

    if (this.error !== null) {
      throw this.error;
    }

    return this.text;
  }
}

function fixture(
  options: {
    insight?: MediaInsight | null;
    business?: Business | null;
    media?: Media | null;
    object?: StoredObjectContent | null;
  } = {},
) {
  const insights = new FakeInsights(options.insight === undefined ? insight() : options.insight);
  const vision = new FakeVision();
  const errors: string[] = [];

  const useCase = new DescribeMediaImage({
    insights,
    media: { getById: async () => (options.media === undefined ? media : options.media) },
    businesses: {
      getById: async () => (options.business === undefined ? business : options.business),
    },
    storage: {
      readObject: async () => (options.object === undefined ? OBJECT : options.object),
    },
    vision,
    onError: (message) => {
      errors.push(message);
    },
  });

  return { useCase, insights, vision, errors };
}

describe("DescribeMediaImage", () => {
  it("captions a ready work image and stores the description", async () => {
    const { useCase, insights, vision } = fixture();

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({
      status: "ready",
      caption: "Un plomero reparando una tubería.",
    });
    expect(vision.calls).toEqual([{ bytes: new Uint8Array([7, 8, 9]), mime: "image/jpeg" }]);
    expect(insights.updates).toEqual([
      { mediaId: media.id, caption: "Un plomero reparando una tubería." },
    ]);
  });

  it("captions a product image too", async () => {
    const { useCase, vision } = fixture({
      insight: insight({ kind: "product", photoId: "pho-2" }),
    });

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result.status).toBe("ready");
    expect(vision.calls).toHaveLength(1);
  });

  it("returns the stored caption without calling the model again", async () => {
    const stored = "Un plomero reparando una tubería.";
    const { useCase, insights, vision } = fixture({ insight: insight({ caption: stored }) });

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "ready", caption: stored });
    expect(vision.calls).toEqual([]);
    expect(insights.updates).toEqual([]);
  });

  it("rejects a flyer because flyers already carry OCR", async () => {
    const { useCase, vision } = fixture({ insight: insight({ kind: "flyer", photoId: null }) });

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "not_supported" });
    expect(vision.calls).toEqual([]);
  });

  it("does not reveal images owned by another account", async () => {
    const { useCase, vision } = fixture();

    const result = await useCase.execute({ accountId: "acc-other", mediaId: media.id });

    expect(result).toEqual({ status: "not_found" });
    expect(vision.calls).toEqual([]);
  });

  it("returns not_found when the stored object is missing", async () => {
    const { useCase, insights, vision } = fixture({ object: null });

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "not_found" });
    expect(insights.updates).toEqual([]);
    expect(vision.calls).toEqual([]);
  });

  it("returns not_found for a missing insight, business or media", async () => {
    const missingInsight = fixture({ insight: null });
    const missingBusiness = fixture({ business: null });
    const missingMedia = fixture({ media: null });

    expect(
      await missingInsight.useCase.execute({ accountId: business.accountId, mediaId: media.id }),
    ).toEqual({ status: "not_found" });
    expect(
      await missingBusiness.useCase.execute({ accountId: business.accountId, mediaId: media.id }),
    ).toEqual({ status: "not_found" });
    expect(
      await missingMedia.useCase.execute({ accountId: business.accountId, mediaId: media.id }),
    ).toEqual({ status: "not_found" });
  });

  it("only captions a ready insight", async () => {
    for (const status of ["pending", "failed"] as const) {
      const { useCase, vision } = fixture({ insight: insight({ status }) });

      expect(await useCase.execute({ accountId: business.accountId, mediaId: media.id })).toEqual({
        status: "not_ready",
      });
      expect(vision.calls).toEqual([]);
    }
  });

  it("does not store an empty caption", async () => {
    const { useCase, insights, vision, errors } = fixture();
    vision.text = "   ";

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "failed" });
    expect(insights.updates).toEqual([]);
    expect(errors).toContain("describe-media-image: empty caption");
  });

  it("bounds a long caption before storing it", async () => {
    const { useCase, insights, vision } = fixture();
    vision.text = "a".repeat(MAX_MEDIA_CAPTION_LENGTH + 20);

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "ready", caption: "a".repeat(MAX_MEDIA_CAPTION_LENGTH) });
    expect(insights.updates[0]?.caption).toHaveLength(MAX_MEDIA_CAPTION_LENGTH);
  });

  it("reports a model failure without storing anything", async () => {
    const { useCase, insights, vision, errors } = fixture();
    vision.error = new Error("model unavailable");

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "failed" });
    expect(insights.updates).toEqual([]);
    expect(errors).toContain("describe-media-image: caption failed");
  });

  it("reports budget exhaustion as its own result", async () => {
    const { useCase, insights, vision } = fixture();
    vision.error = new AiBudgetExceededError("caption");

    const result = await useCase.execute({ accountId: business.accountId, mediaId: media.id });

    expect(result).toEqual({ status: "budget_exhausted" });
    expect(insights.updates).toEqual([]);
  });
});
