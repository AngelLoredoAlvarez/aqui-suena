import {
  noBusinessesAfterTimeReply,
  noOpenProductReply,
  noProductReply,
  renderDirectoryReply,
} from "@aqui-suena/api/domain/support/answer/support-directory-reply";
import type { SupportDirectoryEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import { productQuery } from "@aqui-suena/api/domain/support/answer/support-product-query";
import { formatSupportReply } from "@aqui-suena/api/domain/support/answer/support-reply-format";
import { describe, expect, it } from "vitest";

function hour(
  day: number,
  openMinute: number,
  closeMinute: number,
): SupportDirectoryEntry["hours"][number] {
  return {
    id: `hour-${day}-${openMinute}`,
    businessId: "biz-open",
    day,
    openMinute,
    closeMinute,
  };
}

function entry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-open",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [hour(1, 540, 900)],
    currentLocalTime: "2026-12-05 12:00 PM",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    ...overrides,
  };
}

describe("renderDirectoryReply", () => {
  it("renders open businesses with one bullet and labeled fields", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry()], totalOpen: 1 },
    });

    expect(reply).toBe(
      "Estos negocios están abiertos ahora:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | Horarios: Abre hasta las 3:00 PM",
    );
  });

  it("renders open businesses in English", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1 },
    });

    expect(reply).toBe(
      "These businesses are open now:\n\n" +
        "‣ Tacos El Profe | Address: Calle Reforma 10 | Phone: +525512345678 | Hours: Open until 3:00 PM",
    );
  });

  it("mentions the filtered city or municipality in the intro", () => {
    const spanish = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 1,
        location: "rioverde",
        locationLabel: "Rioverde",
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(spanish).toContain("Estos negocios venden tacos, están abiertos ahora en Rioverde:");

    const combined = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 1,
        delivery: true,
        location: "rioverde",
        locationLabel: "Rioverde",
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(combined).toContain(
      "Estos negocios venden tacos, están abiertos ahora y tienen servicio a domicilio en Rioverde:",
    );

    const english = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [entry()],
        totalOpen: 1,
        location: "rioverde",
        locationLabel: "Rioverde",
      },
      productQuery: productQuery("tacos"),
    });

    expect(english).toContain("These businesses sell tacos, are open now in Rioverde:");
  });

  it("pluralizes singular multiword product labels in product replies", () => {
    const query = productQuery("Necesito un aire acondicionado");

    const intro = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry()], totalOpen: 1 },
      productQuery: query,
    });

    expect(intro).toContain("Estos negocios venden aires acondicionados, están abiertos ahora:");

    const miss = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry()], totalOpen: 1, productFilterMiss: true },
      productQuery: query,
    });

    expect(miss).toContain('No encontré negocios que vendan "aires acondicionados".');
    expect(noOpenProductReply("es", query)).toBe(
      "No encontré negocios abiertos ahora que vendan aires acondicionados.",
    );
  });

  it("does not claim open now for product listings", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ openNow: false })],
        totalOpen: 1,
        listing: true,
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(reply).toContain("Estos negocios venden tacos:");
    expect(reply).not.toContain("abiertos ahora");
  });

  it("mentions open-now and delivery filters in the intro", () => {
    const spanish = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry()], totalOpen: 1, delivery: true },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(spanish).toContain(
      "Estos negocios venden tacos, están abiertos ahora y tienen servicio a domicilio:",
    );

    const englishProduct = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1, delivery: true },
      productQuery: productQuery("tacos"),
    });

    expect(englishProduct).toContain(
      "These businesses sell tacos, are open now and offer delivery:",
    );

    const english = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1, delivery: true },
    });

    expect(english).toContain("These businesses are open now and offer delivery:");
  });

  it("orders by cheapest product and renders product and price when requested", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({ businessId: "biz-burger", businessName: "Burger House" }),
          entry({ businessId: "biz-sofia", businessName: "Lonchería Sofía" }),
        ],
        totalOpen: 2,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      productOffers: new Map([
        ["biz-burger", { name: "Hamburguesa clásica", price: 12000 }],
        ["biz-sofia", { name: "Hamburguesa BBQ", price: 9000 }],
      ]),
      pricePreference: true,
    });

    expect(reply.indexOf("Lonchería Sofía")).toBeLessThan(reply.indexOf("Burger House"));
    expect(reply).toContain("Producto: Hamburguesa BBQ");
    expect(reply).toContain("Precio: $90.00 MXN");
    expect(reply).toContain("Producto: Hamburguesa clásica");
    expect(reply).toContain("Precio: $120.00 MXN");
  });

  it("orders paid businesses before non-paying ones and by price inside each group", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({ businessId: "biz-community", businessName: "Community Cheap" }),
          entry({ businessId: "biz-trades", businessName: "Trades Mid" }),
          entry({ businessId: "biz-commerce", businessName: "Commerce High" }),
        ],
        totalOpen: 3,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      productOffers: new Map([
        ["biz-community", { name: "Hamburguesa económica", price: 9000 }],
        ["biz-trades", { name: "Hamburguesa de oficio", price: 12000 }],
        ["biz-commerce", { name: "Hamburguesa premium", price: 15000 }],
      ]),
      businessPriority: new Map([
        ["biz-trades", 10],
        ["biz-commerce", 20],
      ]),
      pricePreference: true,
    });

    expect(reply.indexOf("Trades Mid")).toBeLessThan(reply.indexOf("Commerce High"));
    expect(reply.indexOf("Commerce High")).toBeLessThan(reply.indexOf("Community Cheap"));
    expect(reply).toContain("Precio: $120.00 MXN");
    expect(reply).toContain("Precio: $150.00 MXN");
    expect(reply).toContain("Precio: $90.00 MXN");
  });

  it("keeps entries without a product offer after priced entries", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({ businessId: "biz-media", businessName: "Media Only" }),
          entry({ businessId: "biz-burger", businessName: "Burger House" }),
        ],
        totalOpen: 2,
      },
      productQuery: { terms: ["hamburguesa"], categories: [] },
      productOffers: new Map([["biz-burger", { name: "Hamburguesa clásica", price: 12000 }]]),
      pricePreference: true,
    });

    expect(reply.indexOf("Burger House")).toBeLessThan(reply.indexOf("Media Only"));
    expect(reply).not.toContain("Producto: undefined");
  });

  it("puts the requested day in the intro and only its range per business", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toBe(
      "Horarios del domingo:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | Horarios: 9:00 AM–3:00 PM",
    );
  });

  it("groups consecutive days with the same schedule in a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [
              hour(1, 540, 900),
              hour(2, 540, 900),
              hour(3, 540, 900),
              hour(4, 540, 900),
              hour(5, 540, 900),
              hour(6, 600, 840),
            ],
          }),
        ],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toBe(
      "Directorio de negocios:\n\n" +
        "‣ Tacos El Profe | Dirección: Calle Reforma 10 | Teléfono: +525512345678 | " +
        "Horarios: lun–vie 9:00 AM–3:00 PM; sáb 10:00 AM–2:00 PM; cerrado dom",
    );
  });

  it("groups consecutive days without hours as closed in a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(2, 540, 900)] })],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Horarios: mar 9:00 AM–3:00 PM; cerrado dom–lun, mié–sáb");
  });

  it("localizes closed days in English", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [
          entry({
            hours: [1, 2, 3, 4, 5, 6].map((day) => hour(day, 540, 1080)),
          }),
        ],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Hours: Mon–Sat 9:00 AM–6:00 PM; closed Sun");
  });

  it("joins multiple ranges of the same day", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 780), hour(0, 960, 1200)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–1:00 PM y 4:00 PM–8:00 PM");
  });

  it("joins three ranges with commas and a final y", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 540, 660), hour(0, 780, 900), hour(0, 1020, 1140)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–11:00 AM, 1:00 PM–3:00 PM y 5:00 PM–7:00 PM");
  });

  it("joins four ranges with commas and a final y", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 480, 600), hour(0, 720, 840), hour(0, 960, 1080), hour(0, 1200, 1320)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain(
      "Horarios: 8:00 AM–10:00 AM, 12:00 PM–2:00 PM, 4:00 PM–6:00 PM y 8:00 PM–10:00 PM",
    );
  });

  it("uses the Oxford comma for three English ranges", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [
          entry({
            hours: [hour(0, 540, 660), hour(0, 780, 900), hour(0, 1020, 1140)],
          }),
        ],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(reply).toContain("Hours: 9:00 AM–11:00 AM, 1:00 PM–3:00 PM, and 5:00 PM–7:00 PM");
  });

  it("formats noon and midnight in 12-hour time", () => {
    const midday = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 0, 720)] })],
        totalOpen: 1,
        requestedDay: 0,
      },
    });

    expect(midday).toContain("Horarios: 12:00 AM–12:00 PM");

    const midnightClose = renderDirectoryReply({
      locale: "es",
      evidence: { entries: [entry({ closesAt: "00:00" })], totalOpen: 1 },
    });

    expect(midnightClose).toContain("Abre hasta las 12:00 AM");
  });

  it("keeps only the requested day when the entry carries the full week", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            hours: [1, 2, 3, 4, 5, 6].map((day) => hour(day, 540, 1080)),
          }),
        ],
        totalOpen: 1,
        requestedDay: 2,
      },
    });

    expect(reply).toContain("Horarios: 9:00 AM–6:00 PM");
    expect(reply).not.toContain(" y 9:00 AM–6:00 PM y ");
  });

  it("renders no-open product replies in both locales", () => {
    expect(noOpenProductReply("es", { terms: ["taco"], categories: [] })).toBe(
      "No encontré negocios abiertos ahora que vendan tacos.",
    );
    expect(noOpenProductReply("en", productQuery("tacos"))).toBe(
      "I couldn't find any businesses open right now selling tacos.",
    );
  });

  it("renders a product filter miss with the requested day", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(0, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 0,
        productFilterMiss: true,
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(reply).toContain(
      'No encontré negocios que vendan "tacos". Estos negocios tienen horario el domingo:',
    );
  });

  it("renders a product filter miss without a day as open alternatives", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 1, productFilterMiss: true },
      productQuery: { terms: ["pizza"], categories: [] },
    });

    expect(reply).toContain(
      'I couldn\'t find businesses selling "pizza". These businesses are open now:',
    );
  });

  it("renders a product filter miss for a full listing", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ openNow: false })],
        totalOpen: 1,
        listing: true,
        productFilterMiss: true,
      },
      productQuery: { terms: ["taco"], categories: [] },
    });

    expect(reply).toContain(
      'No encontré negocios que vendan "tacos". Este es el directorio de negocios:',
    );
  });

  it("preserves complete split and joined product labels in both locales", () => {
    const spanish = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(1, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 1,
      },
      productQuery: productQuery("hoy quiero cenar hot cakes"),
    });

    expect(spanish).toContain("Estos negocios venden hot cakes y tienen horario el lunes:");

    const english = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [entry({ hours: [hour(2, 540, 900)] })],
        totalOpen: 1,
        requestedDay: 2,
      },
      productQuery: productQuery("mañana quiero desayunar hotcakes"),
    });

    expect(english).toContain("These businesses sell hotcakes and have hours on Tuesday:");
  });

  it("names the classification in listing intros in both locales", () => {
    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    const spanish = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ businessCategory: "trades" })],
        totalOpen: 1,
        listing: true,
        location: "rioverde",
        locationLabel: "Rioverde",
        classification,
      },
    });

    expect(spanish).toContain("Directorio de plomeros en Rioverde:");

    const english = renderDirectoryReply({
      locale: "en",
      evidence: {
        entries: [entry({ businessCategory: "trades" })],
        totalOpen: 1,
        listing: true,
        classification,
      },
    });

    expect(english).toContain("Directory of plumbers:");

    const open = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ businessCategory: "trades" })],
        totalOpen: 1,
        classification,
      },
    });

    expect(open).toContain("Estos plomeros están abiertos ahora:");
  });

  it("mentions the after-time filter in day introductions and fallbacks", () => {
    const query = productQuery("tacos");

    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(1, 600, 900)] })],
        totalOpen: 1,
        requestedDay: 1,
        afterMinute: 600,
      },
      productQuery: query,
    });

    expect(reply).toContain(
      "Estos negocios venden tacos y tienen horario el lunes después de las 10:00 AM:",
    );

    const noProduct = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [hour(1, 10 * 60, 15 * 60)] })],
        totalOpen: 1,
        requestedDay: 1,
        afterMinute: 600,
      },
    });

    expect(noProduct).toContain("Horarios del lunes después de las 10:00 AM:");
    expect(noProductReply("es", query, 1, 600)).toBe(
      "No encontré negocios que vendan tacos con horario el lunes después de las 10:00 AM.",
    );
    expect(noProductReply("en", productQuery("tacos"), 1, 600)).toBe(
      "I couldn't find businesses selling tacos with hours on Monday after 10:00 AM.",
    );
    expect(noBusinessesAfterTimeReply("es", 1, 600)).toBe(
      "No encontré negocios con horario el lunes después de las 10:00 AM.",
    );
    expect(noBusinessesAfterTimeReply("en", 1, 600)).toBe(
      "I couldn't find any businesses with hours on Monday after 10:00 AM.",
    );
  });

  it("discloses businesses omitted by the evidence limit", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 4,
        listing: true,
      },
    });

    expect(reply.endsWith("\n\nHay 3 negocios más en el directorio.")).toBe(true);
  });

  it("uses the singular overflow note", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry()],
        totalOpen: 2,
        listing: true,
      },
    });

    expect(reply.endsWith("\n\nHay 1 negocio más en el directorio.")).toBe(true);
  });

  it("uses the open-now overflow note", () => {
    const reply = renderDirectoryReply({
      locale: "en",
      evidence: { entries: [entry()], totalOpen: 3 },
    });

    expect(reply.endsWith("\n\nThere are 2 more open businesses.")).toBe(true);
  });

  it("omits a missing address and phone", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry({
            businessAddress: null,
            businessPhone: null,
            businessCategory: "trades",
          }),
        ],
        totalOpen: 1,
      },
    });

    expect(reply).toBe(
      "Estos negocios están abiertos ahora:\n\n‣ Tacos El Profe | Horarios: Abre hasta las 3:00 PM",
    );
  });

  it("renders a placeholder when a listed business has no hours", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [entry({ hours: [] })],
        totalOpen: 1,
        listing: true,
      },
    });

    expect(reply).toContain("Horarios: no disponible");
  });

  it("keeps the rendered text unchanged after the reply formatter", () => {
    const reply = renderDirectoryReply({
      locale: "es",
      evidence: {
        entries: [
          entry(),
          entry({
            businessId: "biz-loncheria",
            businessName: "Lonchería Sofía",
            businessAddress: "Calle Morelos #45",
          }),
        ],
        totalOpen: 4,
        listing: true,
      },
    });

    expect(formatSupportReply(reply)).toBe(reply);
  });
});
