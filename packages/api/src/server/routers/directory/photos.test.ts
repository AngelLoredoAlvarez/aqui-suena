import type { Subscription } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Photo } from "@aqui-suena/api/domain/directory/model/photo";
import type { FeatureFlags } from "@aqui-suena/api/domain/flags/feature-flags";
import type { Media } from "@aqui-suena/api/domain/media/media";
import type { IngestMediaInsightResult } from "@aqui-suena/api/domain/support/media/use-cases/ingest-media-insight";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import type { BackgroundTasks } from "@aqui-suena/api/server/background";
import { createPhotosRouter } from "@aqui-suena/api/server/routers/directory/photos";
import { subscriptionFor } from "@aqui-suena/api/testing/plan-fixtures";
import { describe, expect, it } from "vitest";

const sample: Photo = {
  id: "ph-1",
  businessId: "biz-1",
  workEntryId: "we-1",
  productId: "pdct-1",
  kind: "product",
  mediaId: "med-1",
  url: null,
  createdAt: new Date("2024-01-01T00:00:00Z"),
};

const business: Business = {
  id: "biz-1",
  accountId: "acc-1",
  name: "Tacos El Güero",
  category: "food",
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
  createdAt: new Date("2024-01-01T00:00:00Z"),
  updatedAt: new Date("2024-01-01T00:00:00Z"),
};

function makeMedia(id: string, kind: Media["kind"] = "product-photo"): Media {
  return {
    id,
    ownerId: "acc-1",
    businessId: "biz-1",
    kind,
    r2Key: `media/v1/acc-1/businesses/biz-1/${kind}/${id}.jpg`,
    mime: "image/jpeg",
    size: 1,
    createdAt: new Date("2024-01-01T00:00:00Z"),
  };
}

function setup(
  photos: Photo[] = [sample],
  businesses: Business[] = [business],
  options: {
    flags?: FeatureFlags;
    ingest?: { execute(input: { mediaId: string }): Promise<IngestMediaInsightResult> };
    background?: BackgroundTasks;
    subscriptions?: Subscription[];
    media?: Media[];
  } = {},
) {
  const repository = new InMemoryPhotoRepository(photos);
  const media = new InMemoryMediaRepository([
    makeMedia("med-1"),
    makeMedia("med-2"),
    ...(options.media ?? []),
  ]);
  const storage = new InMemoryObjectStorage();

  const router = createPhotosRouter({
    photo: repository,
    business: new InMemoryBusinessRepository(businesses),
    subscription: new InMemorySubscriptionRepository(
      options.subscriptions ?? [subscriptionFor("commerce")],
    ),
    media,
    storage,
    ...(options.flags === undefined ? {} : { flags: options.flags }),
    ...(options.ingest === undefined ? {} : { ingest: options.ingest }),
  });

  const caller = router.createCaller({
    user: { id: "u1", accountId: "acc-1" },
    ...(options.background === undefined ? {} : { background: options.background }),
  });

  return { repository, media, storage, caller };
}

function makePhotos(count: number, overrides: Partial<Photo> = {}): Photo[] {
  return Array.from({ length: count }, (_, index) => ({
    ...sample,
    id: `ph-${index + 1}`,
    ...overrides,
  }));
}

class FakeFlags implements FeatureFlags {
  constructor(private readonly enabled: boolean) {}

  async isEnabled(): Promise<boolean> {
    return this.enabled;
  }
}

class FakeBackground implements BackgroundTasks {
  readonly tasks: Promise<unknown>[] = [];

  run(task: Promise<unknown>): void {
    this.tasks.push(task);
  }
}

class FakeIngest {
  readonly mediaIds: string[] = [];

  async execute(input: { mediaId: string }): Promise<IngestMediaInsightResult> {
    this.mediaIds.push(input.mediaId);
    return { status: "unchanged", mediaId: input.mediaId, insightId: "ins-1" };
  }
}

describe("photos router", () => {
  it("lists photos from the repository scoped to a business and signs their media", async () => {
    const { caller } = setup();
    const page = await caller.listByBusiness({ businessId: "biz-1" });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.id).toBe("ph-1");
    expect(page.items[0]?.url).toBe(
      "https://fake.r2/media/v1/acc-1/businesses/biz-1/product-photo/med-1.jpg?signed=1",
    );
  });

  it("keeps a legacy url when the photo has no media", async () => {
    const { caller } = setup([{ ...sample, mediaId: null, url: "https://example.com/legacy.jpg" }]);

    const page = await caller.listByBusiness({ businessId: "biz-1" });

    expect(page.items[0]?.url).toBe("https://example.com/legacy.jpg");
  });

  it("pages photos by business and rejects out-of-range values", async () => {
    const { caller } = setup([
      sample,
      { ...sample, id: "ph-2", createdAt: new Date("2024-01-02T00:00:00Z") },
    ]);
    const first = await caller.listByBusiness({ businessId: "biz-1", limit: 1 });

    expect(first.items).toHaveLength(1);
    expect(first.nextOffset).toBe(1);

    await expect(caller.listByBusiness({ businessId: "biz-1", limit: 101 })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("rejects listing photos of a hidden business with NOT_FOUND", async () => {
    const { caller } = setup([], [{ ...business, hiddenAt: new Date("2024-02-01T00:00:00Z") }]);

    await expect(caller.listByBusiness({ businessId: "biz-1" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects getById with NOT_FOUND when nothing matches", async () => {
    const { caller } = setup([]);

    await expect(caller.getById({ id: "nonexistent" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects getById for a photo of a hidden business", async () => {
    const { caller } = setup(
      [sample],
      [{ ...business, hiddenAt: new Date("2024-02-01T00:00:00Z") }],
    );

    await expect(caller.getById({ id: "ph-1" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a malformed id with BAD_REQUEST", async () => {
    const { caller } = setup();

    await expect(caller.getById({ id: 123 as never })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("rejects deleting a missing photo with NOT_FOUND", async () => {
    const { caller } = setup([]);

    await expect(caller.delete({ id: "nonexistent" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("creates a photo linked to media", async () => {
    const { caller, media, storage } = setup([]);

    const created = await caller.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: null,
      kind: "logo",
      mediaId: "med-1",
    });

    expect(created.id).toBeTruthy();
    expect(created.kind).toBe("logo");
    expect(created.mediaId).toBe("med-1");
    expect(created.url).toContain("med-1.jpg");
    expect(await media.getById("med-1")).not.toBeNull();
    expect(storage.presigned).toHaveLength(0);
  });

  it("enforces the Comunidad one-photo limit", async () => {
    const { caller } = setup([], [business], { subscriptions: [subscriptionFor("community")] });

    const first = await caller.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: null,
      kind: "logo",
      mediaId: "med-1",
    });

    expect(first.id).toBeTruthy();

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "logo",
        mediaId: "med-2",
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("enforces the commerce business photo quota", async () => {
    const { caller } = setup(makePhotos(30));

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "logo",
        mediaId: "med-2",
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("enforces the commerce photo quota per product", async () => {
    const { caller } = setup(
      makePhotos(3, { productId: "pdct-1", workEntryId: null, kind: "product" }),
    );

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: "pdct-1",
        kind: "product",
        mediaId: "med-2",
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("enforces the commerce photo quota per work entry", async () => {
    const { caller } = setup(makePhotos(3, { workEntryId: "we-1", productId: null, kind: "work" }));

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: "we-1",
        productId: null,
        kind: "work",
        mediaId: "med-2",
      }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("allows the last product photo within the quota", async () => {
    const { caller } = setup(
      makePhotos(2, { productId: "pdct-1", workEntryId: null, kind: "product" }),
    );

    const created = await caller.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: "pdct-1",
      kind: "product",
      mediaId: "med-2",
    });

    expect(created.productId).toBe("pdct-1");
  });

  it("rejects attaching media from another business or kind", async () => {
    const { caller, media } = setup();

    const foreign = await media.create({
      ownerId: "acc-2",
      businessId: "biz-1",
      kind: "product-photo",
      r2Key: "media/v1/acc-2/businesses/biz-1/product-photo/foreign.jpg",
      mime: "image/jpeg",
      size: 1,
    });

    const wrongKind = await media.create({
      ownerId: "acc-1",
      businessId: "biz-1",
      kind: "flyer",
      r2Key: "media/v1/acc-1/businesses/biz-1/flyer/wrong.jpg",
      mime: "image/jpeg",
      size: 1,
    });

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "logo",
        mediaId: foreign.id,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "logo",
        mediaId: wrongKind.id,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("updates a photo and replaces its media", async () => {
    const { caller, media } = setup();
    const updated = await caller.update({ id: "ph-1", mediaId: "med-2", kind: "logo" });

    expect(updated?.mediaId).toBe("med-2");
    expect(updated?.kind).toBe("logo");
    expect(updated?.workEntryId).toBe("we-1");
    expect(await media.getById("med-1")).toBeNull();
  });

  it("does not let two photos share one media row", async () => {
    const { caller, media } = setup();

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "product",
        mediaId: "med-1",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await media.getById("med-1")).not.toBeNull();
  });

  it("does not let one photo steal another photo's media", async () => {
    const { caller, media } = setup([sample, { ...sample, id: "ph-2", mediaId: "med-2" }]);

    await expect(caller.update({ id: "ph-2", mediaId: "med-1" })).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(await media.getById("med-1")).not.toBeNull();
    expect(await media.getById("med-2")).not.toBeNull();
  });

  it("keeps the media when the update uses the same media id", async () => {
    const { caller, media } = setup();
    const updated = await caller.update({ id: "ph-1", mediaId: "med-1" });

    expect(updated?.mediaId).toBe("med-1");
    expect(await media.getById("med-1")).not.toBeNull();
  });

  it("allows setting nullable FKs to null explicitly", async () => {
    const { caller } = setup();
    const updated = await caller.update({ id: "ph-1", workEntryId: null, productId: null });

    expect(updated?.workEntryId).toBeNull();
    expect(updated?.productId).toBeNull();
  });

  it("rejects updating a non-existent photo with NOT_FOUND", async () => {
    const { caller } = setup([]);

    await expect(caller.update({ id: "nonexistent", mediaId: "med-1" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("deletes a photo, its media and the stored object", async () => {
    const { caller, media, storage } = setup();
    const key = "media/v1/acc-1/businesses/biz-1/product-photo/med-1.jpg";
    storage.confirm(key, 1, "image/jpeg");

    expect(await caller.delete({ id: "ph-1" })).toBe(true);
    expect(await media.getById("med-1")).toBeNull();
    expect(await storage.head(key)).toBeNull();
  });

  it("schedules an ingest after creating a photo when the flag is enabled", async () => {
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    const { caller } = setup([], undefined, {
      flags: new FakeFlags(true),
      ingest,
      background,
    });

    await caller.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: null,
      kind: "work",
      mediaId: "med-2",
    });

    await Promise.all(background.tasks);

    expect(ingest.mediaIds).toEqual(["med-2"]);
  });

  it("does not schedule an ingest when the flag is disabled", async () => {
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    const { caller } = setup([], undefined, {
      flags: new FakeFlags(false),
      ingest,
      background,
    });

    await caller.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: null,
      kind: "work",
      mediaId: "med-2",
    });

    await Promise.all(background.tasks);

    expect(ingest.mediaIds).toEqual([]);
  });

  it("schedules an ingest after updating a photo", async () => {
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    const { caller } = setup([sample], [business], {
      flags: new FakeFlags(true),
      ingest,
      background,
    });

    await caller.update({ id: "ph-1", kind: "work" });

    await Promise.all(background.tasks);

    expect(ingest.mediaIds).toEqual(["med-1"]);
  });

  it("does not schedule an ingest when an update has no context change", async () => {
    const ingest = new FakeIngest();
    const background = new FakeBackground();

    const { caller } = setup([sample], [business], {
      flags: new FakeFlags(true),
      ingest,
      background,
    });

    await caller.update({ id: "ph-1", kind: "product" });

    expect(background.tasks).toEqual([]);
    expect(ingest.mediaIds).toEqual([]);
  });

  it("creates a business cover from a cover media row", async () => {
    const { caller, media } = setup([], [business], {
      media: [makeMedia("med-cover-1", "cover")],
    });

    const cover = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });

    expect(cover.kind).toBe("cover");
    expect(cover.businessId).toBe("biz-1");
    expect(cover.workEntryId).toBeNull();
    expect(cover.productId).toBeNull();
    expect(cover.mediaId).toBe("med-cover-1");
    expect(cover.url).toBe(
      "https://fake.r2/media/v1/acc-1/businesses/biz-1/cover/med-cover-1.jpg?signed=1",
    );
    expect(await media.getById("med-cover-1")).not.toBeNull();

    const listed = await caller.listByBusiness({ businessId: "biz-1" });

    expect(listed.items).toHaveLength(1);
    expect(listed.items[0]?.kind).toBe("cover");
    expect(listed.items[0]?.url).toBe(cover.url);
  });

  it("replaces the business cover and deletes the previous media and object", async () => {
    const { caller, media, storage } = setup([], [business], {
      media: [makeMedia("med-cover-1", "cover"), makeMedia("med-cover-2", "cover")],
    });

    const previousKey = "media/v1/acc-1/businesses/biz-1/cover/med-cover-1.jpg";

    storage.confirm(previousKey, 1, "image/jpeg");

    const created = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });
    const replaced = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-2" });

    expect(replaced.id).toBe(created.id);
    expect(replaced.mediaId).toBe("med-cover-2");
    expect(replaced.url).toBe(
      "https://fake.r2/media/v1/acc-1/businesses/biz-1/cover/med-cover-2.jpg?signed=1",
    );
    expect(await media.getById("med-cover-1")).toBeNull();
    expect(await storage.head(previousKey)).toBeNull();
    expect((await caller.listByBusiness({ businessId: "biz-1" })).items).toHaveLength(1);
  });

  it("replaces the cover repeatedly without a cooldown", async () => {
    const { caller } = setup([], [business], {
      media: [
        makeMedia("med-cover-1", "cover"),
        makeMedia("med-cover-2", "cover"),
        makeMedia("med-cover-3", "cover"),
      ],
    });

    const first = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });
    const second = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-2" });
    const third = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-3" });

    expect(second.id).toBe(first.id);
    expect(third.id).toBe(first.id);
    expect(third.mediaId).toBe("med-cover-3");
    expect((await caller.listByBusiness({ businessId: "biz-1" })).items).toHaveLength(1);
  });

  it("keeps the current cover when the same media is set again", async () => {
    const { caller, media } = setup([], [business], {
      media: [makeMedia("med-cover-1", "cover")],
    });

    const first = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });
    const again = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });

    expect(again.id).toBe(first.id);
    expect(again.mediaId).toBe("med-cover-1");
    expect(await media.getById("med-cover-1")).not.toBeNull();
  });

  it("lets a Comunidad business set a cover while its photo quota is used", async () => {
    const logo: Photo = {
      ...sample,
      id: "ph-logo",
      kind: "logo",
      mediaId: null,
      url: "https://example.com/logo.jpg",
    };

    const { caller } = setup([logo], [business], {
      subscriptions: [subscriptionFor("community")],
      media: [makeMedia("med-cover-1", "cover")],
    });

    const cover = await caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" });

    expect(cover.kind).toBe("cover");
    expect((await caller.listByBusiness({ businessId: "biz-1" })).items).toHaveLength(2);
  });

  it("rejects setting a cover for a business owned by another account", async () => {
    const { caller } = setup([], [{ ...business, accountId: "acc-2" }], {
      media: [makeMedia("med-cover-1", "cover")],
    });

    await expect(
      caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects media of another kind for the cover", async () => {
    const { caller } = setup();

    await expect(caller.setCover({ businessId: "biz-1", mediaId: "med-1" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("rejects cover media already attached to another photo", async () => {
    const attached: Photo = { ...sample, id: "ph-other", kind: "product", mediaId: "med-cover-1" };

    const { caller } = setup([attached], [business], {
      media: [makeMedia("med-cover-1", "cover")],
    });

    await expect(
      caller.setCover({ businessId: "biz-1", mediaId: "med-cover-1" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("does not let the generic update endpoint change a cover", async () => {
    const cover: Photo = { ...sample, id: "ph-cover", kind: "cover", mediaId: null };
    const { caller } = setup([cover], [business]);

    await expect(caller.update({ id: "ph-cover", kind: "logo" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("does not let the generic create endpoint create covers", async () => {
    const { caller } = setup([], [business], {
      media: [makeMedia("med-cover-1", "cover")],
    });

    await expect(
      caller.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "cover" as never,
        mediaId: "med-cover-1",
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
