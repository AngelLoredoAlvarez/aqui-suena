import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Flyer } from "@aqui-suena/api/domain/directory/model/flyer";
import type { Photo, PhotoKind } from "@aqui-suena/api/domain/directory/model/photo";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import type { WorkEntry } from "@aqui-suena/api/domain/directory/model/work-entry";
import type { Media } from "@aqui-suena/api/domain/media/media";
import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type { AiBudgetPolicy } from "@aqui-suena/api/domain/support/budget/ai-budget";
import type {
  AiUsageKind,
  AiUsageReservation,
} from "@aqui-suena/api/domain/support/budget/ai-usage";
import {
  BudgetedMediaEmbeddingModel,
  BudgetedMediaVisionModel,
} from "@aqui-suena/api/domain/support/budget/budgeted-ai-models";
import type {
  MediaDocumentEmbeddingInput,
  MediaEmbeddingImage,
  MediaEmbeddingModel,
} from "@aqui-suena/api/domain/support/media/media-embedding";
import type { MediaVisionModel } from "@aqui-suena/api/domain/support/media/media-vision";
import { IngestMediaInsight } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryFlyerRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-flyer-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryWorkEntryRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-work-entry-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { InMemoryMediaInsightsRepository } from "@aqui-suena/api/infrastructure/memory/support/in-memory-media-insights-repository";
import { describe, expect, it } from "vitest";

const VECTOR = Array.from({ length: 768 }, () => 0.5);

class FakeEmbedding implements MediaEmbeddingModel {
  readonly model = "@cf/google/embeddinggemma-2";
  readonly calls: MediaDocumentEmbeddingInput[] = [];
  failures = 0;

  async embedDocument(input: MediaDocumentEmbeddingInput): Promise<number[]> {
    this.calls.push(input);

    if (this.failures > 0) {
      this.failures -= 1;

      throw new Error("embedding failed");
    }

    return VECTOR;
  }

  async embedQuery(): Promise<number[]> {
    throw new Error("not used in ingestion");
  }

  async embedImage(): Promise<number[]> {
    throw new Error("not used in ingestion");
  }
}

class FakeVision implements MediaVisionModel {
  readonly model = "@cf/moondream/moondream3.1-9B-A2B";
  readonly calls: MediaEmbeddingImage[] = [];
  text = "2x1 en tacos";

  async extractText(image: MediaEmbeddingImage): Promise<string> {
    this.calls.push(image);

    return this.text;
  }

  async caption(): Promise<string> {
    throw new Error("not used in ingestion");
  }

  async describe(): Promise<string> {
    throw new Error("not used in ingestion");
  }
}

type Fixture = {
  useCase: IngestMediaInsight;
  insights: InMemoryMediaInsightsRepository;
  embedding: FakeEmbedding;
  vision: FakeVision;
  storage: InMemoryObjectStorage;
  media: Media;
  mediaRepository: InMemoryMediaRepository;
  business: Business;
  businesses: InMemoryBusinessRepository;
  photos: InMemoryPhotoRepository;
  flyers: InMemoryFlyerRepository;
  products: InMemoryProductRepository;
  workEntries: InMemoryWorkEntryRepository;
  plan: FakePlanResolver;
  photo?: Photo;
  flyer?: Flyer;
  product?: Product;
  workEntry?: WorkEntry;
};

class FakePlanResolver {
  readonly accounts: string[] = [];

  constructor(public plan: PlanId = "commerce") {}

  async resolve(accountId: string): Promise<PlanId> {
    this.accounts.push(accountId);

    return this.plan;
  }
}

class FakeBudget implements AiBudgetPolicy {
  readonly reserved: AiUsageKind[] = [];
  allowedReservations = Number.POSITIVE_INFINITY;

  async reserve(kind: AiUsageKind): Promise<AiUsageReservation | null> {
    this.reserved.push(kind);

    if (this.allowedReservations <= 0) {
      return null;
    }

    this.allowedReservations -= 1;

    return { day: "2026-12-03", scope: "global", kind, neurons: 1 };
  }

  async settle(): Promise<void> {}
}

async function base() {
  const plan = new FakePlanResolver();
  const businesses = new InMemoryBusinessRepository([]);
  const business = await businesses.create({
    accountId: "acc-1",
    name: "Taquería Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "555-1234",
    email: null,
    address: "Calle Reforma 10",
    timezone: "America/Mexico_City",
    delivery: false,
  });
  const mediaRepository = new InMemoryMediaRepository([]);
  const storage = new InMemoryObjectStorage();
  const insights = new InMemoryMediaInsightsRepository();
  const photos = new InMemoryPhotoRepository([]);
  const flyers = new InMemoryFlyerRepository([]);
  const products = new InMemoryProductRepository([]);
  const workEntries = new InMemoryWorkEntryRepository([]);
  const embedding = new FakeEmbedding();
  const vision = new FakeVision();

  return {
    plan,
    businesses,
    business,
    mediaRepository,
    storage,
    insights,
    photos,
    flyers,
    products,
    workEntries,
    embedding,
    vision,
  };
}

function useCase(
  deps: Awaited<ReturnType<typeof base>>,
  budget?: AiBudgetPolicy,
): IngestMediaInsight {
  const embedding =
    budget === undefined ? deps.embedding : new BudgetedMediaEmbeddingModel(deps.embedding, budget);

  const vision =
    budget === undefined ? deps.vision : new BudgetedMediaVisionModel(deps.vision, budget);

  return new IngestMediaInsight({
    insights: deps.insights,
    media: deps.mediaRepository,
    businesses: deps.businesses,
    plan: deps.plan,
    photos: deps.photos,
    flyers: deps.flyers,
    products: deps.products,
    workEntries: deps.workEntries,
    storage: deps.storage,
    embedding,
    vision,
  });
}

async function mediaFor(
  deps: Awaited<ReturnType<typeof base>>,
  kind: "flyer" | "product-photo",
): Promise<Media> {
  const media = await deps.mediaRepository.create({
    ownerId: "acc-1",
    businessId: deps.business.id,
    kind,
    r2Key: `media/v1/${crypto.randomUUID()}.jpg`,
    mime: "image/jpeg",
    size: 3,
  });

  deps.storage.confirm(media.r2Key, 3, "image/jpeg", new Date(), new Uint8Array([1, 2, 3]));

  return media;
}

async function flyerFixture(budget?: AiBudgetPolicy): Promise<Fixture> {
  const deps = await base();
  const media = await mediaFor(deps, "flyer");
  const flyer = await deps.flyers.create({ businessId: deps.business.id, mediaId: media.id });

  return {
    ...deps,
    useCase: useCase(deps, budget),
    media,
    flyer,
  };
}

async function photoFixture(kind: PhotoKind, budget?: AiBudgetPolicy): Promise<Fixture> {
  const deps = await base();

  const product =
    kind === "product"
      ? await deps.products.create({
          businessId: deps.business.id,
          name: "Tacos al pastor",
          description: "Con piña",
          price: 120,
        })
      : undefined;

  const workEntry =
    kind === "work"
      ? await deps.workEntries.create({
          businessId: deps.business.id,
          title: "Reparación de fuga",
          description: "Tubería del baño",
        })
      : undefined;

  const media = await mediaFor(deps, "product-photo");

  const photo = await deps.photos.create({
    businessId: deps.business.id,
    workEntryId: workEntry?.id ?? null,
    productId: product?.id ?? null,
    kind,
    mediaId: media.id,
  });

  return {
    ...deps,
    useCase: useCase(deps, budget),
    media,
    photo,
    product,
    workEntry,
  };
}

describe("IngestMediaInsight", () => {
  it("OCRs a flyer, embeds its document and image, and stores a ready insight", async () => {
    const fixture = await flyerFixture();

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result).toEqual({
      status: "ready",
      mediaId: fixture.media.id,
      insightId: expect.any(String),
    });

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.status).toBe("ready");
    expect(insight?.kind).toBe("flyer");
    expect(insight?.flyerId).toBe(fixture.flyer?.id);
    expect(insight?.photoId).toBeNull();
    expect(insight?.visibility).toBe("public");
    expect(insight?.attempts).toBe(1);
    expect(insight?.ocrText).toBe("2x1 en tacos");
    expect(insight?.document).toContain("business: Taquería Casa Rosa");
    expect(insight?.document).toContain("plan: commerce");
    expect(insight?.document).toContain("ocr: 2x1 en tacos");
    expect(insight?.embedding).toHaveLength(768);
    expect(insight?.embeddingModel).toBe("@cf/google/embeddinggemma-2");
    expect(insight?.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(fixture.vision.calls).toEqual([
      { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" },
    ]);
    expect(fixture.embedding.calls[0]).toEqual({
      title: "Taquería Casa Rosa",
      text: insight?.document,
      image: { bytes: new Uint8Array([1, 2, 3]), mime: "image/jpeg" },
    });
    expect(fixture.plan.accounts).toEqual(["acc-1"]);
  });

  it("writes the plan resolved from the active subscription into the document", async () => {
    const fixture = await flyerFixture();
    fixture.plan.plan = "trades";

    await fixture.useCase.execute({ mediaId: fixture.media.id });

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.document).toContain("plan: trades");
    expect(insight?.document).not.toContain("plan: commerce");
  });

  it("embeds a work photo with its work-entry facts and skips OCR", async () => {
    const fixture = await photoFixture("work");

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result.status).toBe("ready");

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.kind).toBe("work");
    expect(insight?.photoId).toBe(fixture.photo?.id);
    expect(insight?.flyerId).toBeNull();
    expect(insight?.ocrText).toBeNull();
    expect(insight?.document).toContain("work: Reparación de fuga");
    expect(insight?.document).not.toContain("ocr:");
    expect(fixture.vision.calls).toEqual([]);
    expect(fixture.embedding.calls).toHaveLength(1);
  });

  it("embeds a product photo with its product facts and skips OCR", async () => {
    const fixture = await photoFixture("product");

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result.status).toBe("ready");

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.kind).toBe("product");
    expect(insight?.document).toContain("product: Tacos al pastor");
    expect(insight?.document).toContain("price: 120");
    expect(fixture.vision.calls).toEqual([]);
  });

  it("skips logos without calling a model or storing an insight", async () => {
    const fixture = await photoFixture("logo");

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "logo",
    });
    expect(await fixture.insights.findByMediaId(fixture.media.id)).toBeNull();
    expect(fixture.embedding.calls).toEqual([]);
    expect(fixture.vision.calls).toEqual([]);
  });

  it("keeps one row and skips the model calls when the source is unchanged", async () => {
    const fixture = await flyerFixture();

    await fixture.useCase.execute({ mediaId: fixture.media.id });
    const second = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(second.status).toBe("unchanged");
    expect(fixture.embedding.calls).toHaveLength(1);
    expect(fixture.vision.calls).toHaveLength(1);
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(1);
  });

  it("reprocesses the same media when its structured facts change", async () => {
    const fixture = await photoFixture("product");

    await fixture.useCase.execute({ mediaId: fixture.media.id });

    if (fixture.product !== undefined) {
      await fixture.products.update(fixture.product.id, { price: 150 });
    }

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result.status).toBe("ready");
    expect(fixture.embedding.calls).toHaveLength(2);

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.document).toContain("price: 150");
    expect(insight?.attempts).toBe(1);
  });

  it("stores a failed row and retries it on the next execution", async () => {
    const fixture = await flyerFixture();

    fixture.embedding.failures = 1;

    const first = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(first.status).toBe("failed");
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.status).toBe("failed");
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(1);

    const second = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(second.status).toBe("ready");

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.status).toBe("ready");
    expect(insight?.attempts).toBe(2);
    expect(insight?.error).toBeNull();
    expect(insight?.embedding).toHaveLength(768);
  });

  it("stops retrying after three retries following the first attempt", async () => {
    const fixture = await flyerFixture();

    fixture.embedding.failures = 4;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("failed");
    }

    const fifth = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(fifth).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "attempts_exhausted",
    });
    expect(fixture.embedding.calls).toHaveLength(4);
  });

  it("skips before OCR and restores the attempt when the AI budget is exhausted", async () => {
    const budget = new FakeBudget();
    budget.allowedReservations = 0;

    const fixture = await flyerFixture(budget);

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "budget_exhausted",
    });
    expect(budget.reserved).toEqual(["ocr"]);
    expect(fixture.vision.calls).toEqual([]);
    expect(fixture.embedding.calls).toEqual([]);

    const insight = await fixture.insights.findByMediaId(fixture.media.id);

    expect(insight?.status).toBe("failed");
    expect(insight?.attempts).toBe(0);
    expect(insight?.error).toBe("AI budget exhausted");
  });

  it("stops before the embedding when OCR consumes the last reservation", async () => {
    const budget = new FakeBudget();
    budget.allowedReservations = 1;

    const fixture = await flyerFixture(budget);

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "budget_exhausted",
    });
    expect(budget.reserved).toEqual(["ocr", "embedding"]);
    expect(fixture.vision.calls).toHaveLength(1);
    expect(fixture.embedding.calls).toEqual([]);
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(0);
  });

  it("keeps a failed row retryable across a budget block", async () => {
    const budget = new FakeBudget();
    const fixture = await flyerFixture(budget);

    fixture.embedding.failures = 1;
    expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("failed");
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(1);

    budget.allowedReservations = 0;
    expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("skipped");
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(1);

    budget.allowedReservations = Number.POSITIVE_INFINITY;
    expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("ready");
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(2);
  });

  it("retries failed insights in a sweep", async () => {
    const fixture = await flyerFixture();

    fixture.embedding.failures = 1;
    await fixture.useCase.execute({ mediaId: fixture.media.id });

    const result = await fixture.useCase.retryFailed(10);

    expect(result).toEqual({ attempted: 1, ready: 1, failed: 0, skipped: 0 });
    expect((await fixture.insights.findByMediaId(fixture.media.id))?.attempts).toBe(2);
  });

  it("purges exhausted failed rows", async () => {
    const fixture = await flyerFixture();

    await fixture.insights.save({
      mediaId: "med-exhausted",
      businessId: fixture.business.id,
      photoId: null,
      flyerId: null,
      kind: "flyer",
      visibility: "public",
      ocrText: null,
      caption: null,
      document: "",
      embedding: null,
      embeddingModel: null,
      contentHash: "exhausted-hash",
      status: "failed",
      error: "boom",
      attempts: 4,
    });

    expect(await fixture.useCase.purgeExhausted(10)).toBe(1);
    expect(await fixture.insights.findByMediaId("med-exhausted")).toBeNull();
  });

  it("skips a hidden business and does not persist an insight", async () => {
    const fixture = await flyerFixture();

    await fixture.businesses.update(fixture.business.id, { hiddenAt: new Date() });

    const result = await fixture.useCase.execute({ mediaId: fixture.media.id });

    expect(result).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "business_unavailable",
    });
    expect(await fixture.insights.findByMediaId(fixture.media.id)).toBeNull();
  });

  it("skips a missing media row", async () => {
    const fixture = await flyerFixture();

    expect(await fixture.useCase.execute({ mediaId: "missing" })).toEqual({
      status: "skipped",
      mediaId: "missing",
      reason: "media_missing",
    });
  });
});

describe("IngestMediaInsight stale insight withdrawal", () => {
  it("withdraws a ready insight when the photo becomes a logo", async () => {
    const fixture = await photoFixture("product");

    expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("ready");

    if (fixture.photo === undefined) {
      throw new Error("expected a photo");
    }

    await fixture.photos.update(fixture.photo.id, { kind: "logo" });

    expect(await fixture.useCase.execute({ mediaId: fixture.media.id })).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "logo",
    });
    expect(await fixture.insights.findByMediaId(fixture.media.id)).toBeNull();
  });

  it("withdraws a ready insight when the product is detached", async () => {
    const fixture = await photoFixture("product");

    expect((await fixture.useCase.execute({ mediaId: fixture.media.id })).status).toBe("ready");

    if (fixture.photo === undefined) {
      throw new Error("expected a photo");
    }

    await fixture.photos.update(fixture.photo.id, { productId: null });

    expect(await fixture.useCase.execute({ mediaId: fixture.media.id })).toEqual({
      status: "skipped",
      mediaId: fixture.media.id,
      reason: "missing_context",
    });
    expect(await fixture.insights.findByMediaId(fixture.media.id)).toBeNull();
  });
});
