import { buildMediaKey, parseMediaKey, resolveMediaScope } from "@aqui-suena/api/domain/media/key";
import { type MediaKind, MediaValidationError } from "@aqui-suena/api/domain/media/media-kind";
import { describe, expect, it } from "vitest";

const UUID = "3c8f0a4e-1f3b-4a2c-9d5e-6b7a8c9d0e1f";

describe("buildMediaKey", () => {
  it("builds a business key for every kind and content type", () => {
    expect(
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "product-photo",
        contentType: "image/webp",
        objectId: UUID,
      }),
    ).toBe(`media/v1/acc_123/businesses/biz_456/product-photo/${UUID}.webp`);
    expect(
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "flyer",
        contentType: "image/jpeg",
        objectId: UUID,
      }),
    ).toBe(`media/v1/acc_123/businesses/biz_456/flyer/${UUID}.jpg`);
    expect(
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "spot-audio",
        contentType: "audio/mpeg",
        objectId: UUID,
      }),
    ).toBe(`media/v1/acc_123/businesses/biz_456/spot-audio/${UUID}.mp3`);
    expect(
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "cover",
        contentType: "image/png",
        objectId: UUID,
      }),
    ).toBe(`media/v1/acc_123/businesses/biz_456/cover/${UUID}.png`);
  });

  it("generates a unique object id when none is provided", () => {
    const first = buildMediaKey({
      accountId: "acc_123",
      businessId: "biz_456",
      kind: "flyer",
      contentType: "image/jpeg",
    });

    const second = buildMediaKey({
      accountId: "acc_123",
      businessId: "biz_456",
      kind: "flyer",
      contentType: "image/jpeg",
    });

    expect(first).not.toBe(second);
    expect(first).toMatch(/^media\/v1\/acc_123\/businesses\/biz_456\/flyer\/[0-9a-f-]{36}\.jpg$/);
  });

  it("requires a business id for every kind", () => {
    for (const kind of ["product-photo", "flyer", "spot-audio", "cover"] as const) {
      expect(() =>
        buildMediaKey({
          accountId: "acc_123",
          kind,
          contentType: kind === "spot-audio" ? "audio/mpeg" : "image/jpeg",
          businessId: "",
        }),
      ).toThrow(MediaValidationError);
    }
  });

  it("rejects the removed avatar kind", () => {
    expect(() =>
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "avatar" as MediaKind,
        contentType: "image/png",
      }),
    ).toThrow(MediaValidationError);
  });

  it("rejects a content type the kind does not allow", () => {
    expect(() =>
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "flyer",
        contentType: "audio/mpeg",
        objectId: UUID,
      }),
    ).toThrow(MediaValidationError);
    expect(() =>
      buildMediaKey({
        accountId: "acc_123",
        businessId: "biz_456",
        kind: "flyer",
        contentType: "image/gif",
        objectId: UUID,
      }),
    ).toThrow(MediaValidationError);
  });
});

describe("resolveMediaScope", () => {
  it("maps every kind to its business", () => {
    expect(resolveMediaScope("flyer", "biz_456")).toEqual({
      type: "business",
      businessId: "biz_456",
    });
    expect(resolveMediaScope("cover", "biz_456")).toEqual({
      type: "business",
      businessId: "biz_456",
    });
    expect(resolveMediaScope("product-photo", "biz_456")).toEqual({
      type: "business",
      businessId: "biz_456",
    });
    expect(resolveMediaScope("spot-audio", "biz_456")).toEqual({
      type: "business",
      businessId: "biz_456",
    });
  });

  it("requires a business id for every kind", () => {
    expect(() => resolveMediaScope("flyer", undefined)).toThrow(MediaValidationError);
    expect(() => resolveMediaScope("cover", undefined)).toThrow(MediaValidationError);
  });

  it("rejects the removed avatar kind", () => {
    expect(() => resolveMediaScope("avatar" as MediaKind, "biz_456")).toThrow(MediaValidationError);
  });
});

describe("parseMediaKey", () => {
  it("round-trips a business key", () => {
    const key = buildMediaKey({
      accountId: "acc_123",
      businessId: "biz_456",
      kind: "product-photo",
      contentType: "image/webp",
      objectId: UUID,
    });

    expect(parseMediaKey(key)).toEqual({
      accountId: "acc_123",
      scope: { type: "business", businessId: "biz_456" },
      kind: "product-photo",
      objectId: UUID,
      extension: "webp",
    });
  });

  it("rejects a legacy flat key", () => {
    expect(parseMediaKey(`product-photo/acc_123/${UUID}`)).toBeNull();
  });

  it("rejects an unknown layout version or prefix", () => {
    expect(parseMediaKey(`media/v2/acc_123/businesses/biz_456/flyer/${UUID}.png`)).toBeNull();
    expect(parseMediaKey(`files/v1/acc_123/businesses/biz_456/flyer/${UUID}.png`)).toBeNull();
  });

  it("rejects a malformed object id or extension", () => {
    expect(parseMediaKey("media/v1/acc_123/businesses/biz_456/flyer/not-a-uuid.png")).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/businesses/biz_456/flyer/${UUID}.gif`)).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/businesses/biz_456/flyer/${UUID}`)).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/businesses/biz_456/flyer/${UUID}.PNG`)).toBeNull();
  });

  it("rejects Object.prototype kind names instead of throwing", () => {
    for (const kind of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
      const key = `media/v1/acc_123/businesses/biz_456/${kind}/${UUID}.png`;

      expect(() => parseMediaKey(key)).not.toThrow();
      expect(parseMediaKey(key)).toBeNull();
    }
  });

  it("rejects account-scoped keys and unknown kinds", () => {
    expect(parseMediaKey(`media/v1/acc_123/account/avatar/${UUID}.png`)).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/account/flyer/${UUID}.jpg`)).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/businesses/biz_456/avatar/${UUID}.png`)).toBeNull();
  });

  it("rejects missing or extra path segments", () => {
    expect(parseMediaKey(`media/v1/acc_123/businesses/biz_456/flyer/${UUID}.png/extra`)).toBeNull();
    expect(parseMediaKey("media/v1/acc_123/businesses/biz_456/flyer")).toBeNull();
    expect(parseMediaKey(`media/v1//businesses/biz_456/flyer/${UUID}.png`)).toBeNull();
    expect(parseMediaKey(`media/v1/acc_123/businesses//flyer/${UUID}.png`)).toBeNull();
  });
});
