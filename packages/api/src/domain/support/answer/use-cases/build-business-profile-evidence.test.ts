import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type {
  BusinessDirectoryEntry,
  BusinessDirectoryReader,
} from "@aqui-suena/api/domain/directory/model/business-directory";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { Product } from "@aqui-suena/api/domain/directory/model/product";
import type { Service } from "@aqui-suena/api/domain/directory/model/service";
import { BuildBusinessProfileEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-business-profile-evidence";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-05T18:00:00Z");

function business(id: string, name: string, category: Business["category"] = "food"): Business {
  return {
    id,
    accountId: `acc-${id}`,
    name,
    category,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "+525512345678",
    email: null,
    address: "Calle Reforma 10",
    timezone: "America/Mexico_City",
    delivery: true,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
}

function hour(id: string, businessId: string): Hour {
  return { id, businessId, day: 6, openMinute: 9 * 60, closeMinute: 15 * 60 };
}

function product(id: string, businessId: string, name: string, price: number): Product {
  return {
    id,
    businessId,
    name,
    description: `${name} description`,
    price,
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };
}

function service(id: string, businessId: string, name: string, basePrice: number | null): Service {
  return {
    id,
    businessId,
    name,
    description: `${name} description`,
    basePrice,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
}

class FakeDirectory implements BusinessDirectoryReader {
  calls = 0;

  constructor(private readonly entries: BusinessDirectoryEntry[]) {}

  async listVisible(): Promise<BusinessDirectoryEntry[]> {
    this.calls += 1;

    return this.entries;
  }
}

class FakeProducts {
  readonly calls: string[] = [];

  constructor(private readonly products: Product[]) {}

  async listAllByBusiness(businessId: string): Promise<Product[]> {
    this.calls.push(businessId);

    return this.products.filter((product) => product.businessId === businessId);
  }
}

class FakeServices {
  readonly calls: string[] = [];

  constructor(private readonly services: Service[]) {}

  async listAllByBusiness(businessId: string): Promise<Service[]> {
    this.calls.push(businessId);

    return this.services.filter((service) => service.businessId === businessId);
  }
}

function fixture(options: {
  businesses: BusinessDirectoryEntry[];
  products?: Product[];
  services?: Service[];
  productLimit?: number;
  serviceLimit?: number;
}) {
  const directory = new FakeDirectory(options.businesses);
  const products = new FakeProducts(options.products ?? []);
  const services = new FakeServices(options.services ?? []);
  let clockCalls = 0;

  const builder = new BuildBusinessProfileEvidence({
    directory,
    products,
    services,
    now: () => {
      clockCalls += 1;

      return NOW;
    },
    ...(options.productLimit === undefined ? {} : { productLimit: options.productLimit }),
    ...(options.serviceLimit === undefined ? {} : { serviceLimit: options.serviceLimit }),
  });

  return { builder, directory, products, services, clockCalls: () => clockCalls };
}

describe("BuildBusinessProfileEvidence", () => {
  it("builds a full profile for the named business and prioritizes the named product", async () => {
    const bakery = business("biz-bakery", "Repostería La Dulce");
    const cake = product("prod-cake", "biz-bakery", "Pastel de chocolate", 25000);
    const concha = product("prod-concha", "biz-bakery", "Concha de vainilla", 2500);
    const delivery = service("svc-delivery", "biz-bakery", "Entrega a domicilio", 5000);

    const { builder, directory, products, services, clockCalls } = fixture({
      businesses: [{ business: bakery, hours: [hour("hour-bakery", "biz-bakery")] }],
      products: [concha, cake],
      services: [delivery],
    });

    const evidence = await builder.build(
      "¿cuánto cuesta el pastel de chocolate de Repostería La Dulce?",
    );

    expect(directory.calls).toBe(1);
    expect(products.calls).toEqual(["biz-bakery"]);
    expect(services.calls).toEqual(["biz-bakery"]);
    expect(clockCalls()).toBe(1);
    expect(evidence.entries).toHaveLength(1);
    expect(evidence.entries[0]).toEqual({
      businessId: "biz-bakery",
      businessName: "Repostería La Dulce",
      businessCategory: "food",
      businessAddress: "Calle Reforma 10",
      businessPhone: "+525512345678",
      hours: [hour("hour-bakery", "biz-bakery")],
      currentLocalTime: "2026-12-05 12:00 PM",
      timezone: "America/Mexico_City",
      openNow: true,
      closesAt: "3:00 PM",
      products: [
        {
          productId: "prod-cake",
          name: "Pastel de chocolate",
          description: "Pastel de chocolate description",
          price: 25000,
        },
        {
          productId: "prod-concha",
          name: "Concha de vainilla",
          description: "Concha de vainilla description",
          price: 2500,
        },
      ],
      productTotal: 2,
      services: [
        {
          serviceId: "svc-delivery",
          name: "Entrega a domicilio",
          description: "Entrega a domicilio description",
          basePrice: 5000,
        },
      ],
      serviceTotal: 1,
    });
  });

  it("keeps the business profile when it has no products or services", async () => {
    const bakery = business("biz-bakery", "Repostería La Dulce");

    const { builder } = fixture({
      businesses: [{ business: bakery, hours: [hour("hour-bakery", "biz-bakery")] }],
    });

    const evidence = await builder.build("¿qué vende Repostería La Dulce?");

    expect(evidence.entries).toHaveLength(1);
    expect(evidence.entries[0]).toMatchObject({
      businessName: "Repostería La Dulce",
      businessCategory: "food",
      products: [],
      productTotal: 0,
      services: [],
      serviceTotal: 0,
    });
  });

  it("returns no profile when the message does not name a visible business", async () => {
    const bakery = business("biz-bakery", "Repostería La Dulce");

    const { builder, products, services } = fixture({
      businesses: [{ business: bakery, hours: [] }],
      products: [product("prod-cake", "biz-bakery", "Pastel de chocolate", 25000)],
    });

    const evidence = await builder.build("¿qué vende la panadería?");

    expect(evidence.entries).toEqual([]);
    expect(products.calls).toEqual([]);
    expect(services.calls).toEqual([]);
  });

  it("selects the most specific business name", async () => {
    const short = business("biz-short", "Casa Rosa");
    const specific = business("biz-specific", "Taquería Casa Rosa");

    const { builder } = fixture({
      businesses: [
        { business: short, hours: [] },
        { business: specific, hours: [] },
      ],
    });

    const evidence = await builder.build("¿qué vende Taquería Casa Rosa?");

    expect(evidence.entries.map((entry) => entry.businessId)).toEqual(["biz-specific"]);
  });

  it("caps products and reports the total", async () => {
    const bakery = business("biz-bakery", "Repostería La Dulce");

    const products = Array.from({ length: 12 }, (_, index) =>
      product(`prod-${index}`, "biz-bakery", `Producto ${index}`, 1000 + index),
    );

    const { builder } = fixture({
      businesses: [{ business: bakery, hours: [hour("hour-bakery", "biz-bakery")] }],
      products,
      productLimit: 10,
    });

    const evidence = await builder.build("¿qué vende Repostería La Dulce?");

    expect(evidence.entries[0]?.products).toHaveLength(10);
    expect(evidence.entries[0]?.productTotal).toBe(12);
  });

  it("reports an unknown open state for an invalid timezone", async () => {
    const bakery = { ...business("biz-bakery", "Repostería La Dulce"), timezone: "Not/AZone" };

    const { builder } = fixture({
      businesses: [{ business: bakery, hours: [hour("hour-bakery", "biz-bakery")] }],
    });

    const evidence = await builder.build("¿qué vende Repostería La Dulce?");

    expect(evidence.entries[0]).toMatchObject({
      openNow: null,
      currentLocalTime: null,
      closesAt: null,
    });
  });
});
