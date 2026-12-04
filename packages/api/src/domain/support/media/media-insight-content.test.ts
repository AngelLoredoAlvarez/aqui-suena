import {
  mediaInsightContentHash,
  mediaInsightDocument,
} from "@aqui-suena/api/domain/support/media/media-insight-content";
import { describe, expect, it } from "vitest";

const BUSINESS = {
  name: "Taquería Casa Rosa",
  category: "food" as const,
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  phone: "555-1234",
  address: "Calle Reforma 10",
};

describe("mediaInsightDocument", () => {
  it("composes business, plan, kind and product facts with the OCR text", () => {
    const document = mediaInsightDocument({
      business: BUSINESS,
      planId: "commerce",
      kind: "product",
      product: { name: "Tacos al pastor", description: "Con piña", price: 120 },
      ocrText: "2x1 en tacos",
    });

    expect(document).toBe(
      [
        "business: Taquería Casa Rosa",
        "category: food",
        "plan: commerce",
        "kind: product",
        "phone: 555-1234",
        "address: Calle Reforma 10",
        "product: Tacos al pastor",
        "description: Con piña",
        "price: 120",
        "ocr: 2x1 en tacos",
      ].join("\n"),
    );
  });

  it("includes work facts and omits empty optional fields", () => {
    const document = mediaInsightDocument({
      business: {
        ...BUSINESS,
        phone: null,
        address: null,
      },
      planId: null,
      kind: "work",
      workEntry: { title: "Reparación de fuga", description: null },
    });

    expect(document).toBe(
      [
        "business: Taquería Casa Rosa",
        "category: food",
        "kind: work",
        "work: Reparación de fuga",
      ].join("\n"),
    );
  });
});

describe("mediaInsightContentHash", () => {
  const source = {
    mediaId: "med-1",
    mediaR2Key: "media/v1/a.jpg",
    businessId: "biz-1",
    kind: "product" as const,
    photoId: "pho-1",
    flyerId: null,
    productId: "prod-1",
    workEntryId: null,
    document: "business: Casa Rosa",
    embeddingModel: "@cf/google/embeddinggemma-2",
  };

  it("returns a stable sha-256 hex digest", async () => {
    const first = await mediaInsightContentHash(source);
    const second = await mediaInsightContentHash(source);

    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(second).toBe(first);
  });

  it("changes when the source, document or embedding model changes", async () => {
    const base = await mediaInsightContentHash(source);

    await expect(
      mediaInsightContentHash({ ...source, document: "business: Otra" }),
    ).resolves.not.toBe(base);
    await expect(
      mediaInsightContentHash({ ...source, embeddingModel: "@cf/other/model" }),
    ).resolves.not.toBe(base);
    await expect(mediaInsightContentHash({ ...source, productId: "prod-2" })).resolves.not.toBe(
      base,
    );
  });
});
