import { D1PhotoRepository } from "@aqui-suena/api/infrastructure/directory/d1-photo-repository";
import { ConflictError } from "@aqui-suena/api/shared/domain-error";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { describe, expect, it } from "vitest";

const sampleRow = {
  id: "ph-1",
  business_id: "biz-1",
  work_entry_id: "we-1",
  product_id: "pdct-1",
  kind: "product",
  media_id: "med-old",
  url: "https://example.com/photo.jpg",
  created_at: 1700000000,
};

describe("D1PhotoRepository", () => {
  it("maps D1 rows into photos", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1PhotoRepository(fake.db);

    const page = await repository.listByBusiness({ businessId: "biz-1", limit: 20, offset: 0 });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.id).toBe("ph-1");
    expect(page.items[0]?.businessId).toBe("biz-1");
    expect(page.items[0]?.workEntryId).toBe("we-1");
    expect(page.items[0]?.productId).toBe("pdct-1");
    expect(page.items[0]?.kind).toBe("product");
    expect(page.items[0]?.mediaId).toBe("med-old");
    expect(page.items[0]?.url).toBe("https://example.com/photo.jpg");
    expect(page.items[0]?.createdAt).toBeInstanceOf(Date);
  });

  it("returns null when getById finds nothing", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.getById("nonexistent")).toBeNull();
  });

  it("finds a photo by its media id", async () => {
    const fake = new FakeD1Database(() => ({ first: sampleRow }));
    const repository = new D1PhotoRepository(fake.db);

    const photo = await repository.findByMediaId("med-old");

    expect(photo?.id).toBe("ph-1");
    expect(fake.statements[0]?.sql).toContain("WHERE media_id = ?");
    expect(fake.statements[0]?.params).toEqual(["med-old"]);
  });

  it("lists only photos belonging to the given business", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ ...sampleRow, work_entry_id: null, product_id: null, kind: "logo" }],
    }));
    const repository = new D1PhotoRepository(fake.db);

    const page = await repository.listByBusiness({ businessId: "biz-1", limit: 20, offset: 0 });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.businessId).toBe("biz-1");
  });

  it("finds the photo of a business by kind", async () => {
    const fake = new FakeD1Database(() => ({
      first: { ...sampleRow, work_entry_id: null, product_id: null, kind: "cover" },
    }));

    const repository = new D1PhotoRepository(fake.db);

    const photo = await repository.findByBusinessAndKind("biz-1", "cover");

    expect(photo?.id).toBe("ph-1");
    expect(photo?.kind).toBe("cover");
    expect(fake.statements[0]?.sql).toContain("WHERE business_id = ? AND kind = ?");
    expect(fake.statements[0]?.sql).toContain("LIMIT 1");
    expect(fake.statements[0]?.params).toEqual(["biz-1", "cover"]);
  });

  it("returns null when a business has no photo of the requested kind", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.findByBusinessAndKind("biz-1", "cover")).toBeNull();
  });

  it("lists all photos for a business without paging", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1PhotoRepository(fake.db);

    const photos = await repository.listAllByBusiness("biz-1");

    expect(photos).toHaveLength(1);
    expect(photos[0]?.id).toBe("ph-1");
    expect(fake.statements[0]?.sql).toContain("WHERE business_id = ?");
    expect(fake.statements[0]?.sql).not.toContain("LIMIT");
    expect(fake.statements[0]?.params).toEqual(["biz-1"]);
  });

  it("creates a photo and returns it with generated id and timestamp", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repository = new D1PhotoRepository(fake.db);

    const photo = await repository.create({
      businessId: "biz-1",
      workEntryId: null,
      productId: "pdct-1",
      kind: "product",
      mediaId: "med-1",
    });

    expect(photo).not.toBeNull();
    expect(photo.id).toBeTruthy();
    expect(photo.businessId).toBe("biz-1");
    expect(photo.workEntryId).toBeNull();
    expect(photo.productId).toBe("pdct-1");
    expect(photo.kind).toBe("product");
    expect(photo.mediaId).toBe("med-1");
    expect(photo.url).toBeNull();
    expect(photo.createdAt).toBeInstanceOf(Date);
  });

  it("maps a duplicate media link to CONFLICT", async () => {
    const fake = new FakeD1Database(() => {
      throw new Error("UNIQUE constraint failed: photos.media_id");
    });

    const repository = new D1PhotoRepository(fake.db);

    await expect(
      repository.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "logo",
        mediaId: "med-1",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("maps a duplicate business cover to CONFLICT", async () => {
    const fake = new FakeD1Database(() => {
      throw new Error("UNIQUE constraint failed: photos.business_id");
    });

    const repository = new D1PhotoRepository(fake.db);

    await expect(
      repository.create({
        businessId: "biz-1",
        workEntryId: null,
        productId: null,
        kind: "cover",
        mediaId: "med-cover",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("maps a duplicate cover when updating a photo to the cover kind", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.startsWith("SELECT")) return { first: sampleRow };

      throw new Error("UNIQUE constraint failed: photos.business_id");
    });

    const repository = new D1PhotoRepository(fake.db);

    await expect(
      repository.update("ph-1", { kind: "cover", mediaId: "med-cover" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("updates only the provided fields and preserves the rest", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("WHERE id = ?")) return { first: sampleRow };

      return { run: { success: true } };
    });
    const repository = new D1PhotoRepository(fake.db);

    const updated = await repository.update("ph-1", {
      mediaId: "med-new",
      kind: "logo",
    });

    expect(updated).not.toBeNull();
    expect(updated?.mediaId).toBe("med-new");
    expect(updated?.url).toBe("https://example.com/photo.jpg");
    expect(updated?.kind).toBe("logo");
    expect(updated?.workEntryId).toBe("we-1");
    expect(updated?.productId).toBe("pdct-1");
    expect(updated?.createdAt.getTime()).toBe(1700000000 * 1000);
  });

  it("allows setting nullable FKs to null explicitly", async () => {
    const fake = new FakeD1Database(({ sql }) => {
      if (sql.includes("WHERE id = ?")) return { first: sampleRow };

      return { run: { success: true } };
    });
    const repository = new D1PhotoRepository(fake.db);

    const updated = await repository.update("ph-1", { workEntryId: null, productId: null });

    expect(updated?.workEntryId).toBeNull();
    expect(updated?.productId).toBeNull();
  });

  it("returns null when updating a non-existent photo", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.update("nonexistent", { mediaId: "med-x" })).toBeNull();
  });

  it("deletes an existing photo and returns true", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.delete("ph-1")).toBe(true);
  });

  it("returns false when deleting a non-existent photo", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 0 } }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.delete("nonexistent")).toBe(false);
  });

  it("lists photos for several businesses in one ordered query", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1PhotoRepository(fake.db);

    const photos = await repository.listAllByBusinesses(["biz-1", "biz-2"]);

    expect(photos).toHaveLength(1);
    expect(fake.statements).toHaveLength(1);
    expect(fake.statements[0]?.sql).toContain("WHERE business_id IN (?, ?)");
    expect(fake.statements[0]?.sql).toContain("ORDER BY business_id, created_at, id");
    expect(fake.statements[0]?.params).toEqual(["biz-1", "biz-2"]);
  });

  it("skips the query when there are no business ids (photos)", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repository = new D1PhotoRepository(fake.db);

    expect(await repository.listAllByBusinesses([])).toEqual([]);
    expect(fake.statements).toHaveLength(0);
  });
});
