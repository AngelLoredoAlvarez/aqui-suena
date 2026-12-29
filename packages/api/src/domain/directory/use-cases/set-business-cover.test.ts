import type { Photo } from "@aqui-suena/api/domain/directory/model/photo";
import { setBusinessCover } from "@aqui-suena/api/domain/directory/use-cases/set-business-cover";
import type { Media } from "@aqui-suena/api/domain/media/media";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { ConflictError, NotFoundError, ValidationError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it, vi } from "vitest";

const now = new Date("2024-01-01T00:00:00Z");

function coverMedia(id: string, overrides: Partial<Media> = {}): Media {
  return {
    id,
    ownerId: "acc-1",
    businessId: "biz-1",
    kind: "cover",
    r2Key: `media/v1/acc-1/businesses/biz-1/cover/${id}.jpg`,
    mime: "image/jpeg",
    size: 1,
    createdAt: now,
    ...overrides,
  };
}

function coverPhoto(id: string, mediaId: string | null, url: string | null = null): Photo {
  return {
    id,
    businessId: "biz-1",
    workEntryId: null,
    productId: null,
    kind: "cover",
    mediaId,
    url,
    createdAt: now,
  };
}

function setup(
  photos: Photo[] = [],
  media: Media[] = [
    coverMedia("med-cover-1"),
    coverMedia("med-cover-2"),
    coverMedia("med-cover-3"),
  ],
) {
  const photosRepository = new InMemoryPhotoRepository(photos);
  const mediaRepository = new InMemoryMediaRepository(media);
  const storage = new InMemoryObjectStorage();

  return {
    photos: photosRepository,
    media: mediaRepository,
    storage,
    deps: { photos: photosRepository, media: mediaRepository, storage },
  };
}

describe("setBusinessCover", () => {
  it("creates a cover photo when the business has no cover", async () => {
    const { deps, photos } = setup();

    const photo = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-1",
    });

    expect(photo.kind).toBe("cover");
    expect(photo.businessId).toBe("biz-1");
    expect(photo.workEntryId).toBeNull();
    expect(photo.productId).toBeNull();
    expect(photo.mediaId).toBe("med-cover-1");
    expect(await photos.listAllByBusiness("biz-1")).toHaveLength(1);
  });

  it("replaces the existing cover and deletes the previous media row and object", async () => {
    const { deps, photos, media, storage } = setup([coverPhoto("ph-cover", "med-cover-1")]);

    const previousKey = coverMedia("med-cover-1").r2Key;

    storage.confirm(previousKey, 1, "image/jpeg");

    const photo = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-2",
    });

    expect(photo.id).toBe("ph-cover");
    expect(photo.mediaId).toBe("med-cover-2");
    expect(await media.getById("med-cover-1")).toBeNull();
    expect(await media.getById("med-cover-2")).not.toBeNull();
    expect(await storage.head(previousKey)).toBeNull();
    expect(await photos.listAllByBusiness("biz-1")).toHaveLength(1);
  });

  it("replaces a legacy cover that has no media row", async () => {
    const { deps } = setup([coverPhoto("ph-cover", null, "https://example.com/legacy-cover.jpg")]);

    const photo = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-1",
    });

    expect(photo.id).toBe("ph-cover");
    expect(photo.mediaId).toBe("med-cover-1");
  });

  it("replaces the cover as many times as the owner wants", async () => {
    const { deps, photos } = setup([coverPhoto("ph-cover", "med-cover-1")]);

    const second = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-2",
    });

    const third = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-3",
    });

    expect(second.id).toBe("ph-cover");
    expect(third.id).toBe("ph-cover");
    expect(third.mediaId).toBe("med-cover-3");
    expect(await photos.listAllByBusiness("biz-1")).toHaveLength(1);
  });

  it("keeps the current cover when the same media is attached again", async () => {
    const { deps, media } = setup([coverPhoto("ph-cover", "med-cover-1")]);

    const photo = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-1",
    });

    expect(photo.id).toBe("ph-cover");
    expect(photo.mediaId).toBe("med-cover-1");
    expect(await media.getById("med-cover-1")).not.toBeNull();
  });

  it("rejects media owned by another account or scoped to another business", async () => {
    const { deps } = setup(
      [],
      [
        coverMedia("med-cover-foreign", { ownerId: "acc-2" }),
        coverMedia("med-cover-other-business", { businessId: "biz-2" }),
      ],
    );

    await expect(
      setBusinessCover(deps, {
        accountId: "acc-1",
        businessId: "biz-1",
        mediaId: "med-cover-foreign",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      setBusinessCover(deps, {
        accountId: "acc-1",
        businessId: "biz-1",
        mediaId: "med-cover-other-business",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects media of another kind", async () => {
    const { deps } = setup([], [coverMedia("med-logo", { kind: "product-photo" })]);

    await expect(
      setBusinessCover(deps, { accountId: "acc-1", businessId: "biz-1", mediaId: "med-logo" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects media already attached to another photo", async () => {
    const { deps } = setup([
      {
        id: "ph-other",
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "product",
        mediaId: "med-cover-1",
        url: null,
        createdAt: now,
      },
    ]);

    await expect(
      setBusinessCover(deps, { accountId: "acc-1", businessId: "biz-1", mediaId: "med-cover-1" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("replaces the concurrent winner when a parallel cover creation wins the race", async () => {
    const { deps, media, storage } = setup(
      [],
      [coverMedia("med-cover-1"), coverMedia("med-cover-raced"), coverMedia("med-cover-2")],
    );

    const originalCreate = deps.photos.create.bind(deps.photos);

    const racedKey = coverMedia("med-cover-raced").r2Key;

    storage.confirm(racedKey, 1, "image/jpeg");

    vi.spyOn(deps.photos, "create").mockImplementationOnce(async (input) => {
      await originalCreate({ ...input, mediaId: "med-cover-raced" });
      throw new ConflictError("Business already has a cover");
    });

    const photo = await setBusinessCover(deps, {
      accountId: "acc-1",
      businessId: "biz-1",
      mediaId: "med-cover-1",
    });

    expect(photo.mediaId).toBe("med-cover-1");
    expect(await media.getById("med-cover-raced")).toBeNull();
    expect(await storage.head(racedKey)).toBeNull();
    expect(await deps.photos.listAllByBusiness("biz-1")).toHaveLength(1);
  });
});
