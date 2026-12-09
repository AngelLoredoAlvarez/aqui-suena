import type { VisibleProduct } from "@aqui-suena/api/domain/support/answer/product-catalog";
import { buildProductMatchEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-product-match-evidence";
import { describe, expect, it } from "vitest";

function product(overrides: Partial<VisibleProduct> = {}): VisibleProduct {
  return {
    accountId: "acc-biz-tacos",
    businessId: "biz-tacos",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    productId: "prod-pastor",
    productName: "Taco de pastor",
    productDescription: "Con piña",
    productPrice: 2500,
    ...overrides,
  };
}

describe("buildProductMatchEvidence", () => {
  it("groups matching products by business", () => {
    const evidence = buildProductMatchEvidence([
      product(),
      product({ productId: "prod-suadero", productName: "Taco de suadero", productPrice: 2800 }),
      product({
        businessId: "biz-cake",
        businessName: "Repostería La Dulce",
        productId: "prod-cake",
        productName: "Pastel de chocolate",
        productPrice: 25000,
      }),
    ]);

    expect(evidence.totalBusinesses).toBe(2);
    expect(evidence.entries).toHaveLength(2);
    expect(evidence.entries[0]).toMatchObject({
      businessId: "biz-tacos",
      businessName: "Tacos El Profe",
      businessCategory: "food",
      businessAddress: "Calle Reforma 10",
      businessPhone: "+525512345678",
      totalProducts: 2,
    });
    expect(evidence.entries[0]?.products.map((item) => item.name)).toEqual([
      "Taco de pastor",
      "Taco de suadero",
    ]);
    expect(evidence.entries[1]?.products[0]?.price).toBe(25000);
  });

  it("bounds businesses and products while keeping totals", () => {
    const evidence = buildProductMatchEvidence(
      [
        product(),
        product({ productId: "prod-2", productName: "Taco dos" }),
        product({ productId: "prod-3", productName: "Taco tres" }),
        product({ businessId: "biz-2", businessName: "Otro", productId: "prod-4" }),
      ],
      { business: 1, product: 2 },
    );

    expect(evidence.totalBusinesses).toBe(2);
    expect(evidence.entries).toHaveLength(1);
    expect(evidence.entries[0]?.products).toHaveLength(2);
    expect(evidence.entries[0]?.totalProducts).toBe(3);
  });

  it("returns an empty pack without matches", () => {
    expect(buildProductMatchEvidence([])).toEqual({ entries: [], totalBusinesses: 0 });
  });
});
