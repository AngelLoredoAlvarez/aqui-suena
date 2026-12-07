import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
  SupportBusinessProfileEntry,
  SupportDirectoryEntry,
  SupportEvidenceEntry,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { buildSupportPrompt } from "@aqui-suena/api/domain/support/answer/support-prompt";
import { describe, expect, it } from "vitest";

const plans: Plan[] = [
  {
    id: "community",
    name: "Comunidad",
    audience: "Presencia básica.",
    description: "Anuncia tu negocio sin costo.",
    benefits: ["Contacto directo"],
    priceMonthly: 0,
    priceAnnual: 0,
    currency: "MXN",
    active: true,
    entitlements: ENTITLEMENTS.community,
  },
  {
    id: "commerce",
    name: "Comercios & Catálogo",
    audience: "Catálogo completo.",
    description: "Vende tus productos.",
    benefits: ["Catálogo", "Productos"],
    priceMonthly: 14900,
    priceAnnual: 149000,
    currency: "MXN",
    active: true,
    entitlements: ENTITLEMENTS.commerce,
  },
];

function directoryEntry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-open",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [{ id: "hour-open", businessId: "biz-open", day: 1, openMinute: 540, closeMinute: 900 }],
    currentLocalTime: "2026-12-05 12:00",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    ...overrides,
  };
}

function businessProfileEntry(
  overrides: Partial<SupportBusinessProfileEntry> = {},
): SupportBusinessProfileEntry {
  return {
    businessId: "biz-bakery",
    businessName: "Repostería La Dulce",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [
      { id: "hour-bakery", businessId: "biz-bakery", day: 6, openMinute: 540, closeMinute: 900 },
    ],
    currentLocalTime: "2026-12-05 12:00",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    products: [
      {
        productId: "prod-cake",
        name: "Pastel de chocolate",
        description: "Pastel húmedo de chocolate",
        price: 25000,
      },
    ],
    productTotal: 1,
    services: [
      {
        serviceId: "svc-delivery",
        name: "Entrega a domicilio",
        description: "Entrega en Rioverde",
        basePrice: 5000,
      },
    ],
    serviceTotal: 1,
    ...overrides,
  };
}

function evidenceEntry(overrides: Partial<SupportEvidenceEntry> = {}): SupportEvidenceEntry {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    businessName: "Taqueria Casa Rosa",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    planId: "commerce",
    kind: "flyer",
    document: "Taqueria Casa Rosa | flyer | tacos al pastor",
    ocrText: "2x1 los viernes",
    caption: null,
    productId: null,
    flyerId: null,
    photoId: null,
    productName: null,
    productPrice: null,
    workTitle: null,
    hours: [{ id: "hour-1", businessId: "biz-1", day: 1, openMinute: 540, closeMinute: 1080 }],
    imageUrl: "https://fake.r2/flyer.png?signed=1",
    score: 0.9,
    ...overrides,
  };
}

describe("buildSupportPrompt", () => {
  it("includes the plan catalog with formatted prices", () => {
    const prompt = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });

    expect(prompt).toContain("Comunidad");
    expect(prompt).toContain("Comercios & Catálogo");
    expect(prompt).toContain("$149.00 MXN");
  });

  it("includes the media evidence, hours and product price without image URLs", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [
          evidenceEntry({
            productName: "Tacos al pastor",
            productPrice: 12000,
            workTitle: "Reparación de fuga",
          }),
        ],
      },
    });

    expect(prompt).toContain("Taqueria Casa Rosa");
    expect(prompt).toContain("tacos al pastor");
    expect(prompt).toContain("lun 9:00–18:00");
    expect(prompt).toContain("$120.00 MXN");
    expect(prompt).toContain("Reparación de fuga");
    expect(prompt).not.toContain("https://fake.r2/flyer.png?signed=1");
    expect(prompt).not.toMatch(/https?:\/\//u);
    expect(prompt).not.toContain("plan: commerce");
  });

  it("states the absence of media evidence without breaking the plan path", () => {
    const prompt = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(prompt).toContain("No media evidence");
    expect(prompt).toContain("Comercios & Catálogo");
  });

  it("keeps the evidence-only and injection rules in both locales", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });
    const english = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(spanish).toContain("No inventes precios");
    expect(spanish).toContain("<user_message>");
    expect(english).toContain("Do not invent prices");
    expect(english).toContain("<user_message>");
  });

  it("uses Mexican Spanish with tuteo and forbids voseo and Spain forms", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });

    expect(spanish).toContain("español de México (es-MX)");
    expect(spanish).toContain("tuteo");
    expect(spanish).toContain("No uses voseo");
    expect(spanish).toContain("podés");
    expect(spanish).toContain("vosotros");
    expect(spanish).toContain("ordenador");
  });

  it("keeps the configured locale and the application-name policy", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });
    const english = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(spanish).toContain("aunque el usuario escriba en otro idioma");
    expect(spanish).toContain('usa "la app"');
    expect(spanish).toContain("No escribas URLs");
    expect(english).toContain("even if the user writes in another language");
    expect(english).toContain('use "the app"');
    expect(english).toContain("Do not write URLs");
  });

  it("instructs the model to explain every plan with audience, benefits and price", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });
    const english = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(spanish).toContain("explica cada plan");
    expect(spanish).toContain("para quién es");
    expect(spanish).toContain("beneficios");
    expect(spanish).toContain("precio mensual");
    expect(english).toContain("explain every plan");
    expect(english).toContain("intended audience");
    expect(english).toContain("benefits");
    expect(english).toContain("monthly price");
  });

  it("includes the business profile with products, services, prices and hours", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        businessProfiles: { entries: [businessProfileEntry()] },
      },
    });

    expect(prompt).toContain("Repostería La Dulce");
    expect(prompt).toContain("category: food");
    expect(prompt).toContain("Calle Reforma 10");
    expect(prompt).toContain("+525512345678");
    expect(prompt).toContain("sáb 9:00–15:00");
    expect(prompt).toContain("current_local_time: 2026-12-05 12:00");
    expect(prompt).toContain("open_now: true");
    expect(prompt).toContain("closes_at: 15:00");
    expect(prompt).toContain("Pastel de chocolate");
    expect(prompt).toContain("Pastel húmedo de chocolate");
    expect(prompt).toContain("$250.00 MXN");
    expect(prompt).toContain("Entrega a domicilio");
    expect(prompt).toContain("Entrega en Rioverde");
    expect(prompt).toContain("$50.00 MXN");
  });

  it("marks empty product and service lists instead of omitting them", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        businessProfiles: {
          entries: [
            businessProfileEntry({ products: [], productTotal: 0, services: [], serviceTotal: 0 }),
          ],
        },
      },
    });

    expect(prompt).toContain("products: none");
    expect(prompt).toContain("services: none");
  });

  it("reports products and services left out by the cap", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        businessProfiles: { entries: [businessProfileEntry({ productTotal: 12 })] },
      },
    });

    expect(prompt).toContain("product_total: 12");
    expect(prompt).toContain("products_not_listed: 11");
  });

  it("does not claim there is no evidence when a business profile exists", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        businessProfiles: { entries: [businessProfileEntry()] },
      },
    });

    expect(prompt).not.toContain("No se encontró evidencia de media");
  });

  it("instructs the model to use every listed product and service without inventing", () => {
    const spanish = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: { entries: [], businessProfiles: { entries: [businessProfileEntry()] } },
    });

    const english = buildSupportPrompt({
      locale: "en",
      plans,
      evidence: { entries: [], businessProfiles: { entries: [businessProfileEntry()] } },
    });

    expect(spanish).toContain("ficha de negocio");
    expect(spanish).toContain("incluye cada producto o servicio");
    expect(spanish).toContain("no inventes productos");
    expect(english).toContain("business profile");
    expect(english).toContain("include every listed product or service");
    expect(english).toContain("do not invent products");
  });

  it("includes directory evidence with local time, open_now and closing time", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: { entries: [directoryEntry()], totalOpen: 1 },
      },
    });

    expect(prompt).toContain("Tacos El Profe");
    expect(prompt).toContain("lun 9:00–15:00");
    expect(prompt).toContain("current_local_time: 2026-12-05 12:00");
    expect(prompt).toContain("timezone: America/Mexico_City");
    expect(prompt).toContain("open_now: true");
    expect(prompt).toContain("closes_at: 15:00");
  });

  it("does not claim there is no evidence when directory evidence exists", () => {
    const spanish = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: { entries: [directoryEntry()], totalOpen: 1 },
      },
    });

    const english = buildSupportPrompt({
      locale: "en",
      plans,
      evidence: {
        entries: [],
        directory: { entries: [directoryEntry()], totalOpen: 1 },
      },
    });

    expect(spanish).not.toContain("No se encontró evidencia de media");
    expect(english).not.toContain("No media evidence");
  });

  it("discloses how many open businesses the cap left out", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: { entries: [directoryEntry()], totalOpen: 4 },
      },
    });

    expect(prompt).toContain("3");
    expect(prompt).toMatch(/3 negocios abiertos más/u);
  });

  it("instructs the model to use open_now instead of calculating the time", () => {
    const spanish = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: { entries: [], directory: { entries: [directoryEntry()], totalOpen: 1 } },
    });

    const english = buildSupportPrompt({
      locale: "en",
      plans,
      evidence: { entries: [], directory: { entries: [directoryEntry()], totalOpen: 1 } },
    });

    expect(spanish).toContain("open_now");
    expect(spanish).toContain("no calcules");
    expect(spanish).toContain("No derives a soporte humano");
    expect(english).toContain("open_now");
    expect(english).toContain("do not calculate");
    expect(english).toContain("Do not send a no-open question to human support");
  });

  it("uses a day-specific directory block without open_now", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: {
          entries: [
            directoryEntry({
              hours: [
                {
                  id: "hour-sunday",
                  businessId: "biz-open",
                  day: 0,
                  openMinute: 540,
                  closeMinute: 900,
                },
              ],
            }),
          ],
          totalOpen: 1,
          requestedDay: 0,
        },
      },
    });

    expect(prompt).toContain("Horarios del domingo");
    expect(prompt).toContain("day: domingo");
    expect(prompt).toContain("hours: 9:00–15:00");
    expect(prompt).not.toContain("category: food | open_now");
    expect(prompt).toContain("Si requested_day está presente");
  });

  it("renders a full directory listing without open-now filtering", () => {
    const spanish = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: {
          entries: [directoryEntry({ openNow: false })],
          totalOpen: 1,
          listing: true,
        },
      },
    });

    const english = buildSupportPrompt({
      locale: "en",
      plans,
      evidence: {
        entries: [],
        directory: {
          entries: [directoryEntry({ openNow: false })],
          totalOpen: 1,
          listing: true,
        },
      },
    });

    expect(spanish).toContain("Directorio de negocios:");
    expect(spanish).toContain("listing: true");
    expect(spanish).toContain("lista todos los negocios");
    expect(spanish).not.toContain("category: food | open_now");
    expect(spanish).toContain("hours: lun 9:00–15:00");
    expect(english).toContain("Business directory:");
    expect(english).toContain("list every business");
  });

  it("marks a product filter miss and asks for day alternatives", () => {
    const spanish = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        directory: {
          entries: [directoryEntry()],
          totalOpen: 1,
          requestedDay: 0,
          productFilterMiss: true,
        },
      },
    });

    const english = buildSupportPrompt({
      locale: "en",
      plans,
      evidence: {
        entries: [],
        directory: {
          entries: [directoryEntry()],
          totalOpen: 1,
          requestedDay: 0,
          productFilterMiss: true,
        },
      },
    });

    expect(spanish).toContain("Filtro de producto: sin coincidencias.");
    expect(spanish).toContain("no afirmes que venden el producto");
    expect(english).toContain("Product filter: no matches.");
    expect(english).toContain("do not claim they sell the product");
  });

  it("defines the reply format contract in both locales", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });
    const english = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(spanish).toContain("párrafos cortos");
    expect(spanish).toContain("un ítem por línea");
    expect(spanish).toContain("No uses Markdown");
    expect(english).toContain("short paragraphs");
    expect(english).toContain("one item per line");
    expect(english).toContain("Do not use Markdown");
  });

  it("keeps the assistant on the product topics", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });

    expect(spanish).toContain("Solo responde sobre negocios, productos, servicios");
    expect(spanish).toContain("conocimiento general");
    expect(spanish).toContain("consejos médicos, legales o financieros");
  });

  it("includes product search evidence and listing instructions", () => {
    const prompt = buildSupportPrompt({
      locale: "es",
      plans,
      evidence: {
        entries: [],
        productMatches: {
          entries: [
            {
              businessId: "biz-tacos",
              businessName: "Tacos El Profe",
              businessCategory: "food",
              businessAddress: "Calle Reforma 10",
              businessPhone: "+525512345678",
              products: [
                {
                  productId: "prod-pastor",
                  name: "Taco de pastor",
                  description: "Con piña",
                  price: 2500,
                },
              ],
              totalProducts: 1,
            },
          ],
          totalBusinesses: 3,
        },
      },
    });

    expect(prompt).toContain("Productos encontrados");
    expect(prompt).toContain("Tacos El Profe");
    expect(prompt).toContain("Taco de pastor");
    expect(prompt).toContain("$25.00 MXN");
    expect(prompt).toContain("lista todos los negocios y productos");
    expect(prompt).toContain("2 negocios más sin listar");
    expect(prompt).not.toContain("No se encontró evidencia de media");
  });

  it("forbids evidence meta phrases in the reply voice", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });
    const english = buildSupportPrompt({ locale: "en", plans, evidence: { entries: [] } });

    expect(spanish).toContain("No menciones evidencia");
    expect(spanish).toContain("según la evidencia disponible");
    expect(english).toContain("Do not mention evidence");
    expect(english).toContain("based on the available evidence");
  });
});
