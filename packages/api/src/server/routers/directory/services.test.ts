import type { Subscription } from "@aqui-suena/api/domain/billing/subscriptions/model/subscription";
import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type { Service } from "@aqui-suena/api/domain/directory/model/service";
import { InMemorySubscriptionRepository } from "@aqui-suena/api/infrastructure/memory/billing/in-memory-subscription-repository";
import { InMemoryBusinessRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-business-repository";
import { InMemoryServiceRepository } from "@aqui-suena/api/infrastructure/memory/directory/in-memory-service-repository";
import { createServicesRouter } from "@aqui-suena/api/server/routers/directory/services";
import { subscriptionFor } from "@aqui-suena/api/testing/plan-fixtures";
import { describe, expect, it } from "vitest";

const sample = {
  id: "svc-1",
  businessId: "biz-1",
  name: "Corte de cabello",
  description: "Corte clasico",
  basePrice: 15000,
  createdAt: new Date("2024-01-01T00:00:00Z"),
  updatedAt: new Date("2024-01-01T00:00:00Z"),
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

function setup(
  services: Service[] = [sample],
  businesses: Business[] = [business],
  subscriptions: Subscription[] = [subscriptionFor("trades")],
) {
  const repository = new InMemoryServiceRepository(services);
  const router = createServicesRouter({
    service: repository,
    business: new InMemoryBusinessRepository(businesses),
    subscription: new InMemorySubscriptionRepository(subscriptions),
  });
  const caller = router.createCaller({ user: { id: "u1", accountId: "acc-1" } });

  return { repository, caller };
}

function makeServices(count: number): Service[] {
  return Array.from({ length: count }, (_, index) => ({
    ...sample,
    id: `svc-${index + 1}`,
  }));
}

describe("services router", () => {
  it("lists services from the repository scoped to a business", async () => {
    const { caller } = setup();
    const page = await caller.listByBusiness({ businessId: "biz-1" });

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.id).toBe("svc-1");
  });

  it("pages services by business and rejects out-of-range values", async () => {
    const { caller } = setup([
      sample,
      { ...sample, id: "svc-2", createdAt: new Date("2024-01-02T00:00:00Z") },
    ]);
    const first = await caller.listByBusiness({ businessId: "biz-1", limit: 1 });

    expect(first.items).toHaveLength(1);
    expect(first.nextOffset).toBe(1);

    await expect(caller.listByBusiness({ businessId: "biz-1", limit: 101 })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("rejects listing services of a hidden business with NOT_FOUND", async () => {
    const { caller } = setup([], [{ ...business, hiddenAt: new Date("2024-02-01T00:00:00Z") }]);

    await expect(caller.listByBusiness({ businessId: "biz-1" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects getById for a service of a hidden business", async () => {
    const { caller } = setup(
      [sample],
      [{ ...business, hiddenAt: new Date("2024-02-01T00:00:00Z") }],
    );

    await expect(caller.getById({ id: "svc-1" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects getById with NOT_FOUND when nothing matches", async () => {
    const { caller } = setup([]);

    await expect(caller.getById({ id: "nonexistent" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects a malformed id with BAD_REQUEST", async () => {
    const { caller } = setup();

    await expect(caller.getById({ id: 123 as never })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("rejects deleting a missing service with NOT_FOUND", async () => {
    const { caller } = setup([]);

    await expect(caller.delete({ id: "nonexistent" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("creates a service with generated id", async () => {
    const { caller } = setup([]);
    const created = await caller.create({
      businessId: "biz-1",
      name: "Corte",
      description: null,
      basePrice: null,
    });

    expect(created.id).toBeTruthy();
    expect(created.name).toBe("Corte");
    expect(created.basePrice).toBeNull();
  });

  it("rejects creating a service on Comunidad", async () => {
    const { caller } = setup([], [business], [subscriptionFor("community")]);

    await expect(
      caller.create({ businessId: "biz-1", name: "Corte", description: null, basePrice: null }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("enforces the trades service quota", async () => {
    const { caller } = setup(makeServices(30));

    await expect(
      caller.create({ businessId: "biz-1", name: "Extra", description: null, basePrice: null }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: expect.stringContaining("UPGRADE_REQUIRED"),
    });
  });

  it("allows the last service within the trades quota", async () => {
    const { caller } = setup(makeServices(29));

    const created = await caller.create({
      businessId: "biz-1",
      name: "Last one",
      description: null,
      basePrice: null,
    });

    expect(created.name).toBe("Last one");
  });

  it("updates a service and preserves unprovided fields", async () => {
    const { caller } = setup();
    const updated = await caller.update({ id: "svc-1", name: "Corte premium", basePrice: 20000 });

    expect(updated?.name).toBe("Corte premium");
    expect(updated?.basePrice).toBe(20000);
    expect(updated?.description).toBe("Corte clasico");
  });

  it("rejects updating a non-existent service with NOT_FOUND", async () => {
    const { caller } = setup([]);

    await expect(caller.update({ id: "nonexistent", name: "X" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("deletes a service and reports success", async () => {
    const { caller } = setup();

    expect(await caller.delete({ id: "svc-1" })).toBe(true);
  });
});
