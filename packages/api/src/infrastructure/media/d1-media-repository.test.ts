import { D1MediaRepository } from "@aqui-suena/api/infrastructure/media/d1-media-repository";
import { FakeD1Database } from "@aqui-suena/api/testing/d1";
import { normalizeSql } from "@aqui-suena/api/testing/sql";
import { describe, expect, it } from "vitest";

const sampleRow = {
  id: "m-1",
  owner_id: "acc-1",
  business_id: "biz-1",
  kind: "flyer",
  r2_key: "media/v1/acc-1/businesses/biz-1/flyer/key.jpg",
  mime: "image/jpeg",
  size: 512,
  created_at: 1700000000,
};

describe("D1MediaRepository", () => {
  it("maps D1 rows into media (listByOwner)", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1MediaRepository(fake.db);

    const page = await repository.listByOwner({ ownerId: "acc-1", limit: 20, offset: 0 });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.id).toBe("m-1");
    expect(page.items[0]?.ownerId).toBe("acc-1");
    expect(page.items[0]?.businessId).toBe("biz-1");
    expect(page.items[0]?.kind).toBe("flyer");
    expect(page.items[0]?.r2Key).toBe("media/v1/acc-1/businesses/biz-1/flyer/key.jpg");
    expect(page.items[0]?.mime).toBe("image/jpeg");
    expect(page.items[0]?.size).toBe(512);
    expect(page.items[0]?.createdAt).toBeInstanceOf(Date);
    expect(page.items[0]?.createdAt.getTime()).toBe(1700000000 * 1000);
  });

  it("pages by owner with deterministic order, LIMIT and OFFSET", async () => {
    const fake = new FakeD1Database();
    const repository = new D1MediaRepository(fake.db);

    await repository.listByOwner({ ownerId: "acc-1", limit: 5, offset: 10 });

    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(
      /WHERE owner_id = \? ORDER BY created_at, id LIMIT \? OFFSET \?/,
    );
    expect(fake.statements[0]?.params).toEqual(["acc-1", 5, 10]);
  });

  it("returns null when getById finds nothing", async () => {
    const fake = new FakeD1Database(() => ({ first: null }));
    const repository = new D1MediaRepository(fake.db);

    expect(await repository.getById("nonexistent")).toBeNull();
  });

  it("creates a media record and returns it with generated id and timestamp", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true } }));
    const repository = new D1MediaRepository(fake.db);

    const media = await repository.create({
      ownerId: "acc-1",
      businessId: "biz-1",
      kind: "flyer",
      r2Key: "media/v1/acc-1/businesses/biz-1/flyer/key.jpg",
      mime: "image/jpeg",
      size: 512,
    });

    expect(media).not.toBeNull();
    expect(media.id).toBeTruthy();
    expect(media.ownerId).toBe("acc-1");
    expect(media.businessId).toBe("biz-1");
    expect(media.kind).toBe("flyer");
    expect(media.r2Key).toBe("media/v1/acc-1/businesses/biz-1/flyer/key.jpg");
    expect(media.mime).toBe("image/jpeg");
    expect(media.size).toBe(512);
    expect(media.createdAt).toBeInstanceOf(Date);
  });

  it("finds a row by its object key", async () => {
    const fake = new FakeD1Database(() => ({ first: sampleRow }));
    const repository = new D1MediaRepository(fake.db);

    const media = await repository.findByR2Key(sampleRow.r2_key);

    expect(media?.id).toBe("m-1");
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(/WHERE r2_key = \?/);
    expect(fake.statements[0]?.params).toEqual([sampleRow.r2_key]);
  });

  it("pages media by business", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1MediaRepository(fake.db);

    await repository.listByBusiness({ businessId: "biz-1", limit: 5, offset: 10 });

    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(
      /WHERE business_id = \? ORDER BY created_at, id LIMIT \? OFFSET \?/,
    );
    expect(fake.statements[0]?.params).toEqual(["biz-1", 5, 10]);
  });

  it("returns every stored object key", async () => {
    const fake = new FakeD1Database(() => ({
      all: [{ r2_key: "media/v1/a" }, { r2_key: "media/v1/b" }],
    }));

    const repository = new D1MediaRepository(fake.db);

    expect(await repository.listAllR2Keys()).toEqual(["media/v1/a", "media/v1/b"]);
    expect(normalizeSql(fake.statements[0]?.sql)).toMatch(/SELECT r2_key FROM media/);
  });

  it("deletes an existing media and returns true", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 1 } }));
    const repository = new D1MediaRepository(fake.db);

    expect(await repository.delete("m-1")).toBe(true);
  });

  it("returns false when deleting a non-existent media", async () => {
    const fake = new FakeD1Database(() => ({ run: { success: true, changes: 0 } }));
    const repository = new D1MediaRepository(fake.db);

    expect(await repository.delete("nonexistent")).toBe(false);
  });

  it("loads several media rows in one query", async () => {
    const fake = new FakeD1Database(() => ({ all: [sampleRow] }));
    const repository = new D1MediaRepository(fake.db);

    const media = await repository.getByIds(["med-1", "med-2"]);

    expect(media).toHaveLength(1);
    expect(fake.statements).toHaveLength(1);
    expect(fake.statements[0]?.sql).toContain("WHERE id IN (?, ?)");
    expect(fake.statements[0]?.params).toEqual(["med-1", "med-2"]);
  });

  it("skips the query when there are no media ids", async () => {
    const fake = new FakeD1Database(() => ({ all: [] }));
    const repository = new D1MediaRepository(fake.db);

    expect(await repository.getByIds([])).toEqual([]);
    expect(fake.statements).toHaveLength(0);
  });
});
