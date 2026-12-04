import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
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

  it("keeps the assistant on the product topics", () => {
    const spanish = buildSupportPrompt({ locale: "es", plans, evidence: { entries: [] } });

    expect(spanish).toContain("Solo responde sobre negocios, productos, servicios");
    expect(spanish).toContain("conocimiento general");
    expect(spanish).toContain("consejos médicos, legales o financieros");
  });
});
