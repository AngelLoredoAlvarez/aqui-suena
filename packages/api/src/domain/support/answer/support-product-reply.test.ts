import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import type { SupportProductMatchEvidence } from "@aqui-suena/api/domain/support/answer/support-evidence";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { renderProductReply } from "@aqui-suena/api/domain/support/answer/support-product-reply";
import { describe, expect, it } from "vitest";

function hour(day: number, openMinute: number, closeMinute: number): Hour {
  return {
    id: `hour-${day}-${openMinute}`,
    businessId: "biz-burger",
    day,
    openMinute,
    closeMinute,
  };
}

function product(
  overrides: Partial<SupportProductMatchEvidence["entries"][number]> = {},
): SupportProductMatchEvidence["entries"][number] {
  return {
    businessId: "biz-burger",
    businessName: "Burger House",
    businessCategory: "food",
    businessAddress: "Av. Juárez #120",
    businessPhone: "+52 487 200 1010",
    products: [
      {
        productId: "prod-classic",
        name: "Hamburguesa clásica",
        description: "Con queso",
        price: 12000,
      },
    ],
    totalProducts: 1,
    ...overrides,
  };
}

describe("renderProductReply", () => {
  it("renders a business with address, phone, hours and product price", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      hoursByBusinessId: new Map([["biz-burger", [hour(1, 720, 1320)]]]),
    });

    expect(reply).toBe(
      "Estos negocios venden hamburguesas:\n\n" +
        "‣ Burger House | Dirección: Av. Juárez #120 | Teléfono: +52 487 200 1010 | " +
        "Horarios: lun 12:00 PM–10:00 PM; cerrado dom, mar–sáb",
    );
  });

  it("renders featured businesses before product matches", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      hoursByBusinessId: new Map([["biz-burger", [hour(1, 720, 1320)]]]),
      featuredLines: ["★ Lonchería Sofía | Hamburguesas | Destacado"],
    });

    expect(reply).toContain("Estos negocios venden hamburguesas:");
    expect(reply).toContain("★ Lonchería Sofía | Hamburguesas | Destacado");
    expect(reply).toContain("‣ Burger House");
    expect(reply.indexOf("★ Lonchería Sofía")).toBeLessThan(reply.indexOf("‣ Burger House"));
  });

  it("does not render product lines in the card details", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: {
        entries: [
          product({
            products: [
              {
                productId: "prod-classic",
                name: "Hamburguesa clásica",
                description: null,
                price: 12000,
              },
              {
                productId: "prod-bbq",
                name: "Hamburguesa BBQ",
                description: null,
                price: 15000,
              },
            ],
            totalProducts: 2,
          }),
        ],
        totalBusinesses: 1,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      hoursByBusinessId: new Map([["biz-burger", [hour(1, 540, 900)]]]),
    });

    expect(reply).not.toContain("Producto:");
    expect(reply).not.toContain("Hamburguesa clásica");
    expect(reply).not.toContain("Hamburguesa BBQ");
  });

  it("orders by cheapest product and renders product and price when requested", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: {
        entries: [
          product({
            businessId: "biz-burger",
            businessName: "Burger House",
            products: [
              {
                productId: "prod-classic",
                name: "Hamburguesa clásica",
                description: null,
                price: 12000,
              },
            ],
            totalProducts: 1,
          }),
          product({
            businessId: "biz-sofia",
            businessName: "Lonchería Sofía",
            products: [
              {
                productId: "prod-bbq",
                name: "Hamburguesa BBQ",
                description: null,
                price: 9000,
              },
            ],
            totalProducts: 1,
          }),
        ],
        totalBusinesses: 2,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      pricePreference: true,
    });

    expect(reply.indexOf("Lonchería Sofía")).toBeLessThan(reply.indexOf("Burger House"));
    expect(reply).toContain("Producto: Hamburguesa BBQ");
    expect(reply).toContain("Precio: $90.00 MXN");
    expect(reply).toContain("Producto: Hamburguesa clásica");
    expect(reply).toContain("Precio: $120.00 MXN");
  });

  it("orders paid businesses before non-paying ones and by price inside each group", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: {
        entries: [
          product({
            businessId: "biz-community",
            businessName: "Community Cheap",
            planId: "community",
            products: [
              {
                productId: "prod-community",
                name: "Hamburguesa económica",
                description: null,
                price: 9000,
              },
            ],
            totalProducts: 1,
          }),
          product({
            businessId: "biz-trades",
            businessName: "Trades Mid",
            planId: "trades",
            products: [
              {
                productId: "prod-trades",
                name: "Hamburguesa de oficio",
                description: null,
                price: 12000,
              },
            ],
            totalProducts: 1,
          }),
          product({
            businessId: "biz-commerce",
            businessName: "Commerce High",
            planId: "commerce",
            products: [
              {
                productId: "prod-commerce",
                name: "Hamburguesa premium",
                description: null,
                price: 15000,
              },
            ],
            totalProducts: 1,
          }),
        ],
        totalBusinesses: 3,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      pricePreference: true,
    });

    expect(reply.indexOf("Trades Mid")).toBeLessThan(reply.indexOf("Commerce High"));
    expect(reply.indexOf("Commerce High")).toBeLessThan(reply.indexOf("Community Cheap"));
    expect(reply).toContain("Precio: $120.00 MXN");
    expect(reply).toContain("Precio: $150.00 MXN");
    expect(reply).toContain("Precio: $90.00 MXN");
  });

  it("renders English price-ranked product replies", () => {
    const reply = renderProductReply({
      locale: "en",
      evidence: {
        entries: [
          product({
            products: [
              {
                productId: "prod-bbq",
                name: "Hamburguesa BBQ",
                description: null,
                price: 9000,
              },
            ],
            totalProducts: 1,
          }),
        ],
        totalBusinesses: 1,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      pricePreference: true,
    });

    expect(reply).toContain("Product: Hamburguesa BBQ");
    expect(reply).toContain("Price: $90.00 MXN");
  });

  it("renders featured lines after price-ranked product matches", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      pricePreference: true,
      featuredLines: ["★ Lonchería Sofía | Hamburguesas | Destacado"],
    });

    expect(reply.indexOf("‣ Burger House")).toBeLessThan(reply.indexOf("★ Lonchería Sofía"));
  });

  it("renders unavailable hours when the directory has none", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
    });

    expect(reply).toContain("Horarios: no disponible");
  });

  it("keeps the original split product label instead of canonical stems", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: productQuery("hoy quiero cenar hot cakes"),
    });

    expect(reply).toContain("Estos negocios venden hot cakes:");
  });

  it("preserves connector prepositions in plural product labels", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: productQuery("Que negocios venden agua de horchata"),
    });

    expect(reply).toContain("Estos negocios venden aguas de horchata:");
  });

  it("pluralizes singular multiword product labels in the intro and no-results sentence", () => {
    const query = productQuery("Necesito un aire acondicionado");

    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: query,
    });

    expect(reply).toContain("Estos negocios venden aires acondicionados:");

    const noResults = renderProductReply({
      locale: "es",
      evidence: { entries: [], totalBusinesses: 0 },
      productQuery: query,
    });

    expect(noResults).toBe("No encontré negocios que vendan aires acondicionados.");
  });

  it("renders a no-results sentence", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [], totalBusinesses: 0 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
    });

    expect(reply).toBe("No encontré negocios que vendan hamburguesas.");
  });

  it("renders English product cards", () => {
    const reply = renderProductReply({
      locale: "en",
      evidence: { entries: [product()], totalBusinesses: 1 },
      productQuery: { terms: ["hamburger"], categories: [] },
      hoursByBusinessId: new Map([["biz-burger", [hour(1, 720, 1320)]]]),
    });

    expect(reply).toContain("These businesses sell products matching your search:");
    expect(reply).not.toContain("Product:");
  });

  it("discloses omitted businesses", () => {
    const reply = renderProductReply({
      locale: "es",
      evidence: { entries: [product()], totalBusinesses: 3 },
      productQuery: { terms: ["hamburguesa"], categories: [] },
    });

    expect(reply.endsWith("\n\nHay 2 negocios más con ese producto.")).toBe(true);
  });
});
