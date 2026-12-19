import {
  SUPPORT_LANGUAGE_RESOURCES,
  SUPPORT_LANGUAGE_RESOURCES_VERSION,
} from "@aqui-suena/api/domain/support/answer/support-language-resources";
import { describe, expect, it } from "vitest";

function matches(patterns: readonly RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

describe("support language resources", () => {
  it("exposes a versioned resource set", () => {
    expect(Number.isInteger(SUPPORT_LANGUAGE_RESOURCES_VERSION)).toBe(true);
    expect(SUPPORT_LANGUAGE_RESOURCES_VERSION).toBeGreaterThanOrEqual(1);
  });

  it("separates Spanish and English stopwords and chat variants", () => {
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("quiero");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).not.toContain("want");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.stopwords).toContain("want");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.stopwords).not.toContain("quiero");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.chatVariants.q).toBe("que");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.chatVariants).toEqual({});
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("ahorita");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("mandan");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("busca");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("busquen");
    expect(SUPPORT_LANGUAGE_RESOURCES.es.stopwords).toContain("quiere");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.stopwords).toContain("delivery");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.stopwords).toContain("search");
    expect(SUPPORT_LANGUAGE_RESOURCES.en.stopwords).toContain("need");
  });

  it("stores locale intent patterns as data", () => {
    const { es, en } = SUPPORT_LANGUAGE_RESOURCES;

    expect(matches(es.intent.product, "quiero tacos")).toBe(true);
    expect(matches(es.intent.product, "busca tacos")).toBe(true);
    expect(matches(en.intent.product, "which businesses sell tacos")).toBe(true);
    expect(matches(en.intent.product, "search for tacos")).toBe(true);
    expect(matches(es.intent.product, "which businesses sell tacos")).toBe(false);
    expect(matches(en.intent.product, "quiero tacos")).toBe(false);

    expect(matches(es.intent.directoryOrHours, "abren hoy")).toBe(true);
    expect(matches(en.intent.directoryOrHours, "open now")).toBe(true);
    expect(matches(es.intent.delivery, "mandan a domicilio")).toBe(true);
    expect(matches(es.intent.delivery, "tienen servicio a domicilio")).toBe(true);
    expect(matches(es.intent.delivery, "hacen delivery")).toBe(true);
    expect(matches(es.intent.delivery, "¿cuál es el domicilio?")).toBe(false);
    expect(matches(en.intent.delivery, "with delivery")).toBe(true);
    expect(matches(en.intent.delivery, "do you deliver?")).toBe(true);
    expect(matches(es.intent.dining, "quiero cenar")).toBe(true);
    expect(matches(es.intent.listing, "lista de negocios")).toBe(true);
    expect(matches(en.intent.listing, "list of businesses")).toBe(true);
    expect(matches(es.intent.planCatalog, "planes")).toBe(true);
    expect(matches(en.intent.planCatalog, "plans")).toBe(true);
    expect(matches(es.intent.cheapest, "hamburguesas baratas")).toBe(true);
    expect(matches(en.intent.cheapest, "cheapest hamburgers")).toBe(true);
    expect(matches(es.intent.productService, "tienen telefono")).toBe(true);
    expect(matches(en.intent.productService, "phone number")).toBe(true);
  });
});
