import { BuildSupportEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-support-evidence";
import type { MediaInsightRetrievalMatch } from "@aqui-suena/api/domain/support/media/media-insight-retriever";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryFlyerRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-flyer-repository";
import { InMemoryHourRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-hour-repository";
import { InMemoryPhotoRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-photo-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryWorkEntryRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-work-entry-repository";
import { InMemoryMediaRepository } from "@aqui-suena/api/infrastructure/memory/media/in-memory-media-repository";
import { InMemoryObjectStorage } from "@aqui-suena/api/infrastructure/memory/media/in-memory-object-storage";
import { describe, expect, it } from "vitest";

async function fixture() {
  const businesses = new InMemoryBusinessRepository([]);

  const business = await businesses.create({
    accountId: "acc-1",
    name: "Taqueria Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "+525512345678",
    email: null,
    address: "Calle Reforma 10",
    timezone: "America/Mexico_City",
    delivery: false,
  });

  const media = new InMemoryMediaRepository([]);

  const flyerMedia = await media.create({
    ownerId: "acc-1",
    businessId: business.id,
    kind: "flyer",
    r2Key: "media/flyer.png",
    mime: "image/png",
    size: 10,
  });

  const productMedia = await media.create({
    ownerId: "acc-1",
    businessId: business.id,
    kind: "product-photo",
    r2Key: "media/product.png",
    mime: "image/png",
    size: 10,
  });

  const workMedia = await media.create({
    ownerId: "acc-1",
    businessId: business.id,
    kind: "product-photo",
    r2Key: "media/work.png",
    mime: "image/png",
    size: 10,
  });

  const photos = new InMemoryPhotoRepository([]);
  const products = new InMemoryProductRepository([]);

  const product = await products.create({
    businessId: business.id,
    name: "Tacos al pastor",
    description: "Con piña",
    price: 12000,
  });

  const productPhoto = await photos.create({
    businessId: business.id,
    workEntryId: null,
    productId: product.id,
    kind: "product",
    mediaId: productMedia.id,
  });

  const workEntries = new InMemoryWorkEntryRepository([]);

  const workEntry = await workEntries.create({
    businessId: business.id,
    title: "Reparación de fuga",
    description: "Tubería del baño",
  });

  await photos.create({
    businessId: business.id,
    workEntryId: workEntry.id,
    productId: null,
    kind: "work",
    mediaId: workMedia.id,
  });

  const flyers = new InMemoryFlyerRepository([], businesses);
  const flyer = await flyers.create({ businessId: business.id, mediaId: flyerMedia.id });

  const hours = new InMemoryHourRepository([]);
  await hours.create({ businessId: business.id, day: 1, openMinute: 540, closeMinute: 1080 });

  const storage = new InMemoryObjectStorage();

  const builder = new BuildSupportEvidence({
    businesses,
    hours,
    products,
    workEntries,
    photos,
    flyers,
    media,
    storage,
    maxTextLength: 120,
  });

  return {
    builder,
    business,
    flyerMedia,
    productMedia,
    workMedia,
    product,
    productPhoto,
    workEntry,
    flyer,
    storage,
  };
}

function match(
  mediaId: string,
  kind: MediaInsightRetrievalMatch["kind"],
  overrides: Partial<MediaInsightRetrievalMatch> = {},
): MediaInsightRetrievalMatch {
  return {
    mediaId,
    businessId: "biz-1",
    accountId: "acc-1",
    kind,
    category: "food",
    planId: "commerce",
    document: "Taqueria Casa Rosa | flyer | tacos al pastor",
    ocrText: "2x1 los viernes",
    caption: null,
    score: 0.9,
    ...overrides,
  };
}

describe("BuildSupportEvidence", () => {
  it("builds a flyer entry with business, hours and the flyer id", async () => {
    const { builder, business, flyerMedia, flyer } = await fixture();

    const pack = await builder.build(
      [match(flyerMedia.id, "flyer", { businessId: business.id })],
      5,
    );

    const entry = pack.entries[0];

    expect(pack.entries).toHaveLength(1);
    expect(entry?.businessId).toBe(business.id);
    expect(entry?.businessName).toBe("Taqueria Casa Rosa");
    expect(entry?.businessCategory).toBe("food");
    expect(entry?.businessAddress).toBe("Calle Reforma 10");
    expect(entry?.businessPhone).toBe("+525512345678");
    expect(entry?.planId).toBe("commerce");
    expect(entry?.kind).toBe("flyer");
    expect(entry?.flyerId).toBe(flyer.id);
    expect(entry?.productId).toBeNull();
    expect(entry?.photoId).toBeNull();
    expect(entry?.ocrText).toBe("2x1 los viernes");
    expect(entry?.hours).toEqual([
      {
        id: expect.any(String),
        businessId: business.id,
        day: 1,
        openMinute: 540,
        closeMinute: 1080,
      },
    ]);
    expect(entry?.imageUrl).toBe("https://fake.r2/media/flyer.png?signed=1");
  });

  it("builds product and work entries with their structured facts", async () => {
    const { builder, business, productMedia, workMedia, product, productPhoto, workEntry } =
      await fixture();

    const pack = await builder.build(
      [
        match(productMedia.id, "product", { businessId: business.id }),
        match(workMedia.id, "work", { businessId: business.id }),
      ],
      5,
    );

    expect(pack.entries[0]?.productName).toBe("Tacos al pastor");
    expect(pack.entries[0]?.productPrice).toBe(product.price);
    expect(pack.entries[0]?.productId).toBe(product.id);
    expect(pack.entries[0]?.photoId).toBe(productPhoto.id);
    expect(pack.entries[0]?.flyerId).toBeNull();
    expect(pack.entries[0]?.workTitle).toBeNull();
    expect(pack.entries[1]?.workTitle).toBe(workEntry.title);
    expect(pack.entries[1]?.productName).toBeNull();
    expect(pack.entries[1]?.productId).toBeNull();
  });

  it("skips matches whose business no longer exists", async () => {
    const { builder, flyerMedia } = await fixture();

    const pack = await builder.build(
      [match(flyerMedia.id, "flyer", { businessId: "biz-missing" })],
      5,
    );

    expect(pack.entries).toEqual([]);
  });

  it("caps the pack at the requested limit", async () => {
    const { builder, business, flyerMedia } = await fixture();

    const pack = await builder.build(
      [
        match(flyerMedia.id, "flyer", { businessId: business.id }),
        match("med-2", "flyer", { businessId: business.id }),
        match("med-3", "flyer", { businessId: business.id }),
      ],
      2,
    );

    expect(pack.entries).toHaveLength(2);
  });

  it("bounds long evidence text", async () => {
    const { builder, business, flyerMedia } = await fixture();

    const pack = await builder.build(
      [match(flyerMedia.id, "flyer", { businessId: business.id, document: "x".repeat(500) })],
      1,
    );

    expect(pack.entries[0]?.document.length).toBeLessThanOrEqual(121);
    expect(pack.entries[0]?.document.endsWith("…")).toBe(true);
  });
});
