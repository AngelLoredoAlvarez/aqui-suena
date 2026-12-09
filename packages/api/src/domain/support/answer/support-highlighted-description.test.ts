import type { SupportEvidenceEntry } from "@aqui-suena/api/domain/support/answer/support-evidence";
import {
  buildHighlightedDescriptionPrompt,
  parseHighlightedDescriptions,
} from "@aqui-suena/api/domain/support/answer/support-highlighted-description";
import { describe, expect, it } from "vitest";

function entry(overrides: Partial<SupportEvidenceEntry> = {}): SupportEvidenceEntry {
  return {
    mediaId: "med-1",
    businessId: "biz-1",
    businessName: "Lonchería Sofía",
    businessCategory: "food",
    businessAddress: "Calle Morelos #45",
    businessPhone: "+52 487 123 4567",
    planId: "commerce",
    kind: "flyer",
    document: "Lonchería Sofía | flyer | hamburguesas\nplan: commerce",
    ocrText: "Hamburguesas, especialidades y promociones",
    caption: null,
    productId: null,
    flyerId: "flyer-1",
    photoId: null,
    productName: "Hamburguesas",
    productPrice: 9000,
    workTitle: null,
    hours: [],
    imageUrl: null,
    score: 0.9,
    ...overrides,
  };
}

describe("highlighted descriptions", () => {
  it("builds evidence without plan lines", () => {
    const prompt = buildHighlightedDescriptionPrompt([entry()], "es");

    expect(prompt.system).toContain("80 caracteres");
    expect(prompt.user).toContain("biz-1");
    expect(prompt.user).not.toContain("plan:");
    expect(prompt.user).not.toContain("commerce");
  });

  it("parses valid descriptions and rejects invented facts", () => {
    const valid = parseHighlightedDescriptions(
      JSON.stringify([{ businessId: "biz-1", description: "Hamburguesas y especialidades." }]),
      [entry()],
    );

    expect(valid.get("biz-1")).toBe("Hamburguesas y especialidades.");

    const jsObject = parseHighlightedDescriptions(
      "[\n  { businessId: 'biz-1', description: 'Hamburguesas y antojitos.' }\n]",
      [entry()],
    );

    expect(jsObject.get("biz-1")).toBe("Hamburguesas y antojitos.");

    const inventedPrice = parseHighlightedDescriptions(
      JSON.stringify([{ businessId: "biz-1", description: "Hamburguesas desde $999." }]),
      [entry()],
    );

    expect(inventedPrice.size).toBe(0);

    const planMention = parseHighlightedDescriptions(
      JSON.stringify([{ businessId: "biz-1", description: "Negocio Destacado en el plan." }]),
      [entry()],
    );

    expect(planMention.size).toBe(0);

    expect(parseHighlightedDescriptions("not-json", [entry()]).size).toBe(0);
  });
});
