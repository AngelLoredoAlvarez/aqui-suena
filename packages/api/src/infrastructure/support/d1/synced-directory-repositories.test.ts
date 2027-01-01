import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import type { Service } from "@aqui-suena/api/domain/directory/model/service";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryProductRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-product-repository";
import { InMemoryServiceRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-service-repository";
import {
  SyncedBusinessRepository,
  SyncedProductRepository,
  SyncedServiceRepository,
} from "@aqui-suena/api/infrastructure/support/d1/synced-directory-repositories";
import { describe, expect, it, vi } from "vitest";

const CREATED_AT = new Date("2026-12-01T12:00:00Z");

function product(id: string, businessId: string): Product {
  return {
    id,
    businessId,
    name: `Producto ${id}`,
    description: null,
    price: 100,
    createdAt: CREATED_AT,
  };
}

function service(id: string, businessId: string): Service {
  return {
    id,
    businessId,
    name: `Servicio ${id}`,
    description: null,
    basePrice: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  };
}

function business(id: string, accountId = "acc-1"): Business {
  return {
    id,
    accountId,
    name: `Negocio ${id}`,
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
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  };
}

function vocabulary() {
  return { syncBusiness: vi.fn(async (_businessId: string) => 1) };
}

function catalog() {
  return { removeBusiness: vi.fn(async (_businessId: string) => {}) };
}

describe("SyncedProductRepository", () => {
  it("delegates reads without syncing", async () => {
    const inner = new InMemoryProductRepository([product("prod-1", "biz-1")]);
    const sync = vocabulary();
    const repository = new SyncedProductRepository(inner, sync);

    await expect(repository.getById("prod-1")).resolves.toMatchObject({ id: "prod-1" });
    await expect(repository.listAllByBusiness("biz-1")).resolves.toHaveLength(1);
    await expect(repository.listAllByBusinesses(["biz-1", "biz-2"])).resolves.toHaveLength(1);
    await expect(
      repository.listByBusiness({ businessId: "biz-1", limit: 10, offset: 0 }),
    ).resolves.toMatchObject({ items: [expect.anything()] });
    expect(sync.syncBusiness).not.toHaveBeenCalled();
  });

  it("syncs the vocabulary and invalidates the catalog after creating", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedProductRepository(
      new InMemoryProductRepository([]),
      sync,
      invalidate,
    );

    const created = await repository.create({
      businessId: "biz-1",
      name: "Taco al pastor",
      description: null,
      price: 40,
    });

    expect(sync.syncBusiness).toHaveBeenCalledWith("biz-1");
    expect(invalidate.removeBusiness).toHaveBeenCalledWith("biz-1");
    expect(created.businessId).toBe("biz-1");
  });

  it("syncs after an update that matched and skips it when nothing matched", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedProductRepository(
      new InMemoryProductRepository([product("prod-1", "biz-1")]),
      sync,
      invalidate,
    );

    await expect(repository.update("prod-1", { name: "Nuevo" })).resolves.toMatchObject({
      name: "Nuevo",
    });
    expect(sync.syncBusiness).toHaveBeenCalledTimes(1);
    expect(invalidate.removeBusiness).toHaveBeenCalledWith("biz-1");

    await expect(repository.update("missing", { name: "Nuevo" })).resolves.toBeNull();
    expect(sync.syncBusiness).toHaveBeenCalledTimes(1);
  });

  it("syncs the deleted product's business and keeps the result when nothing is deleted", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedProductRepository(
      new InMemoryProductRepository([product("prod-1", "biz-1")]),
      sync,
      invalidate,
    );

    await expect(repository.delete("prod-1")).resolves.toBe(true);
    expect(sync.syncBusiness).toHaveBeenCalledWith("biz-1");
    expect(invalidate.removeBusiness).toHaveBeenCalledWith("biz-1");

    await expect(repository.delete("missing")).resolves.toBe(false);
    expect(sync.syncBusiness).toHaveBeenCalledTimes(1);
  });

  it("leaves the catalog alone when no invalidation is wired", async () => {
    const sync = vocabulary();
    const repository = new SyncedProductRepository(new InMemoryProductRepository([]), sync);

    await expect(
      repository.create({ businessId: "biz-1", name: "Taco", description: null, price: 40 }),
    ).resolves.toMatchObject({ businessId: "biz-1" });
    expect(sync.syncBusiness).toHaveBeenCalledWith("biz-1");
  });
});

describe("SyncedServiceRepository", () => {
  it("delegates reads without syncing", async () => {
    const inner = new InMemoryServiceRepository([service("svc-1", "biz-1")]);
    const sync = vocabulary();
    const repository = new SyncedServiceRepository(inner, sync);

    await expect(repository.getById("svc-1")).resolves.toMatchObject({ id: "svc-1" });
    await expect(repository.listAllByBusiness("biz-1")).resolves.toHaveLength(1);
    await expect(
      repository.listByBusiness({ businessId: "biz-1", limit: 10, offset: 0 }),
    ).resolves.toMatchObject({ items: [expect.anything()] });
    expect(sync.syncBusiness).not.toHaveBeenCalled();
  });

  it("syncs and invalidates after create, update and delete", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedServiceRepository(
      new InMemoryServiceRepository([service("svc-1", "biz-1")]),
      sync,
      invalidate,
    );

    await repository.create({
      businessId: "biz-1",
      name: "Cableado",
      description: null,
      basePrice: null,
    });
    await expect(repository.update("svc-1", { name: "Nuevo" })).resolves.toMatchObject({
      name: "Nuevo",
    });
    await expect(repository.update("missing", { name: "Nuevo" })).resolves.toBeNull();
    await expect(repository.delete("svc-1")).resolves.toBe(true);
    await expect(repository.delete("missing")).resolves.toBe(false);

    expect(sync.syncBusiness).toHaveBeenCalledTimes(3);
    expect(invalidate.removeBusiness).toHaveBeenCalledTimes(3);
    expect(sync.syncBusiness).toHaveBeenCalledWith("biz-1");
  });

  it("works without a catalog invalidation", async () => {
    const sync = vocabulary();
    const repository = new SyncedServiceRepository(new InMemoryServiceRepository([]), sync);

    await expect(
      repository.create({
        businessId: "biz-1",
        name: "Cableado",
        description: null,
        basePrice: null,
      }),
    ).resolves.toMatchObject({ businessId: "biz-1" });
    expect(sync.syncBusiness).toHaveBeenCalledWith("biz-1");
  });
});

describe("SyncedBusinessRepository", () => {
  it("delegates reads without syncing", async () => {
    const inner = new InMemoryBusinessRepository([business("biz-1")]);
    const sync = vocabulary();
    const repository = new SyncedBusinessRepository(inner, sync);

    await expect(repository.getById("biz-1")).resolves.toMatchObject({ id: "biz-1" });
    await expect(repository.getByIdForOwner("biz-1")).resolves.toMatchObject({ id: "biz-1" });
    await expect(repository.listAll()).resolves.toHaveLength(1);
    await expect(repository.listAllByAccount("acc-1")).resolves.toHaveLength(1);
    await expect(repository.list({ limit: 10, cursor: null })).resolves.toMatchObject({
      items: [{ id: "biz-1" }],
    });
    await expect(
      repository.listByAccount({ accountId: "acc-1", limit: 10, offset: 0 }),
    ).resolves.toMatchObject({ items: [expect.anything()] });
    await expect(repository.listExpired(CREATED_AT, 10)).resolves.toEqual([]);
    expect(sync.syncBusiness).not.toHaveBeenCalled();
  });

  it("syncs and invalidates after create, update and delete", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedBusinessRepository(
      new InMemoryBusinessRepository([business("biz-1")]),
      sync,
      invalidate,
    );

    const created = await repository.create({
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
      delivery: false,
    });

    expect(sync.syncBusiness).toHaveBeenCalledWith(created.id);
    expect(invalidate.removeBusiness).toHaveBeenCalledWith(created.id);

    await expect(repository.update("biz-1", { name: "Nuevo" })).resolves.toMatchObject({
      name: "Nuevo",
    });
    await expect(repository.update("missing", { name: "Nuevo" })).resolves.toBeNull();

    await expect(repository.delete("biz-1")).resolves.toBe(true);
    await expect(repository.delete("missing")).resolves.toBe(false);

    expect(sync.syncBusiness).toHaveBeenCalledTimes(3);
    expect(invalidate.removeBusiness).toHaveBeenCalledTimes(3);
  });

  it("syncs every business removed with the account", async () => {
    const sync = vocabulary();
    const invalidate = catalog();
    const repository = new SyncedBusinessRepository(
      new InMemoryBusinessRepository([business("biz-1"), business("biz-2")]),
      sync,
      invalidate,
    );

    await expect(repository.deleteByAccount("acc-1")).resolves.toBe(2);
    expect(sync.syncBusiness.mock.calls).toEqual([["biz-1"], ["biz-2"]]);
    expect(invalidate.removeBusiness.mock.calls).toEqual([["biz-1"], ["biz-2"]]);
  });

  it("works without a catalog invalidation", async () => {
    const sync = vocabulary();
    const repository = new SyncedBusinessRepository(new InMemoryBusinessRepository([]), sync);

    const created = await repository.create({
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
      delivery: false,
    });

    expect(sync.syncBusiness).toHaveBeenCalledWith(created.id);
  });
});
