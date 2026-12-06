import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type {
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

  it("keeps the assistant on the product topics", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });

    expect(spanish).toContain("Solo responde sobre negocios, productos, servicios");
    expect(spanish).toContain("conocimiento general");
    expect(spanish).toContain("consejos médicos, legales o financieros");
  });
});
