import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { encodeCursor } from "@aqui-suena/api/shared/pagination/cursor";
import { describe, expect, it } from "vitest";

function makeBusiness(id: string, createdAt: Date): Business {
  return {
    id,
    accountId: "acc-1",
    name: `Business ${id}`,
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: null,
    email: null,
    address: null,
    timezone: "UTC",
    delivery: false,
    hiddenAt: null,
    retainedUntil: null,
    createdAt,
    updatedAt: createdAt,
  };
}

describe("InMemoryBusinessRepository", () => {
  it("creates a business with no hidden/retention state", async () => {
    const repo = new InMemoryBusinessRepository([]);

    const business = await repo.create({
      accountId: "acc-1",
      name: "Casa Rosa",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "America/Mexico_City",
      delivery: true,
    });

    expect(business.hiddenAt).toBeNull();
    expect(business.retainedUntil).toBeNull();
  });

  it("lists businesses whose retention has expired", async () => {
    const repo = new InMemoryBusinessRepository([]);

    await repo.create({
      accountId: "acc-1",
      name: "Visible",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "UTC",
      delivery: false,
    });

    const expired = await repo.create({
      accountId: "acc-1",
      name: "Expired",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "UTC",
      delivery: false,
    });

    await repo.update(expired.id, {
      hiddenAt: new Date("2025-11-01T00:00:00Z"),
      retainedUntil: new Date("2026-01-01T00:00:00Z"),
    });

    const now = new Date("2026-02-01T00:00:00Z");

    const expiredBusinesses = await repo.listExpired(now, 50);

    expect(expiredBusinesses.map((business) => business.id)).toEqual([expired.id]);
  });

  it("does not list businesses still within their retention window", async () => {
    const repo = new InMemoryBusinessRepository([]);

    const retained = await repo.create({
      accountId: "acc-1",
      name: "Retained",
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
      phone: null,
      email: null,
      address: null,
      timezone: "UTC",
      delivery: false,
    });

    await repo.update(retained.id, {
      hiddenAt: new Date("2026-01-01T00:00:00Z"),
      retainedUntil: new Date("2026-03-01T00:00:00Z"),
    });

    const now = new Date("2026-02-01T00:00:00Z");

    const expiredBusinesses = await repo.listExpired(now, 50);

    expect(expiredBusinesses).toEqual([]);
    expect(await repo.getByIdForOwner(retained.id)).not.toBeNull();
  });
});

describe("InMemoryBusinessRepository.list", () => {
  const a = makeBusiness("biz-a", new Date("2024-01-01T00:00:00Z"));

  const dateB = new Date("2024-01-02T00:00:00Z");
  const b = makeBusiness("biz-b", new Date("2024-01-02T00:00:00Z"));
  const epochB = Math.floor(dateB.getTime() / 1000);

  const c = makeBusiness("biz-c", new Date("2024-01-03T00:00:00Z"));

  it("returns all visible businesses sorted by (createdAt, id)", async () => {
    const repo = new InMemoryBusinessRepository([c, a, b]);

    const page = await repo.list({ limit: 20, cursor: null });

    expect(page.items.map((item) => item.id)).toEqual(["biz-a", "biz-b", "biz-c"]);
    expect(page.nextCursor).toBeNull();
  });

  it("returns limit items and a cursor when there are more", async () => {
    const repo = new InMemoryBusinessRepository([a, b, c]);

    const page = await repo.list({ limit: 2, cursor: null });

    expect(page.items.map((item) => item.id)).toEqual(["biz-a", "biz-b"]);
    expect(page.nextCursor).toBe(encodeCursor({ createdAt: epochB, id: "biz-b" }));
  });

  it("returns only businesses after the cursor", async () => {
    const repo = new InMemoryBusinessRepository([a, b, c]);
    const cursor = encodeCursor({ createdAt: epochB, id: "biz-b" });

    const page = await repo.list({ limit: 20, cursor });

    expect(page.items.map((item) => item.id)).toEqual(["biz-c"]);
    expect(page.nextCursor).toBeNull();
  });

  it("excludes hidden businesses", async () => {
    const hidden = {
      ...makeBusiness("biz-hidden", new Date("2024-01-04T00:00:00Z")),
      hiddenAt: new Date("2024-01-04T00:00:00Z"),
    };

    const repo = new InMemoryBusinessRepository([a, b, c, hidden]);

    const page = await repo.list({ limit: 20, cursor: null });

    expect(page.items.map((item) => item.id)).toEqual(["biz-a", "biz-b", "biz-c"]);
  });

  it("sorts by id when createdAt ties", async () => {
    const d = makeBusiness("biz-d", new Date("2024-01-01T00:00:00Z"));

    const repo = new InMemoryBusinessRepository([d, a]);

    const page = await repo.list({ limit: 20, cursor: null });

    expect(page.items.map((item) => item.id)).toEqual(["biz-a", "biz-d"]);
  });
});

describe("InMemoryBusinessRepository deleteByAccount", () => {
  it("deletes every business of the account, hidden ones included", async () => {
    const repo = new InMemoryBusinessRepository([
      makeBusiness("b1", new Date("2026-01-01")),
      { ...makeBusiness("b2", new Date("2026-01-02")), hiddenAt: new Date("2026-02-01") },
      { ...makeBusiness("b3", new Date("2026-01-03")), accountId: "acc-2" },
    ]);

    expect(await repo.deleteByAccount("acc-1")).toBe(2);
    expect(await repo.getById("b1")).toBeNull();
    expect(await repo.getById("b2")).toBeNull();
    expect(await repo.getById("b3")).not.toBeNull();
  });

  it("returns zero when nothing is left for that account", async () => {
    const repo = new InMemoryBusinessRepository([makeBusiness("b1", new Date())]);

    await repo.deleteByAccount("acc-1");

    expect(await repo.deleteByAccount("acc-1")).toBe(0);
  });
});
