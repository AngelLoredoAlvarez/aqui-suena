import { ENTITLEMENTS } from "@aqui-suena/api/domain/plans/entitlements";
import type { Plan } from "@aqui-suena/api/domain/plans/plans";
import {
  stripInvalidTimes,
  validateSupportAnswer,
} from "@aqui-suena/api/domain/support/answer/support-answer-validation";
import type {
  SupportBusinessProfileEntry,
  SupportDirectoryEntry,
  SupportEvidenceEntry,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import { describe, expect, it } from "vitest";

const plans: Plan[] = [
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

function entry(overrides: Partial<SupportEvidenceEntry> = {}): SupportEvidenceEntry {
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
    productName: "Tacos al pastor",
    productPrice: 12000,
    workTitle: null,
    hours: [{ id: "hour-1", businessId: "biz-1", day: 1, openMinute: 540, closeMinute: 1080 }],
    imageUrl: null,
    score: 0.9,
    ...overrides,
  };
}

function directoryEntry(overrides: Partial<SupportDirectoryEntry> = {}): SupportDirectoryEntry {
  return {
    businessId: "biz-open",
    businessName: "Tacos El Profe",
    businessCategory: "food",
    businessAddress: "Calle Reforma 10",
    businessPhone: "+525512345678",
    hours: [{ id: "hour-open", businessId: "biz-open", day: 1, openMinute: 540, closeMinute: 900 }],
    currentLocalTime: "2026-12-05 12:00 PM",
    timezone: "America/Mexico_City",
    openNow: true,
    closesAt: "15:00",
    ...overrides,
  };
}

function validate(reply: string, entries: SupportEvidenceEntry[] = [entry()]) {
  return validateSupportAnswer(reply, { evidence: { entries }, plans });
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
    currentLocalTime: "2026-12-05 12:00 PM",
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

function validateBusinessProfile(reply: string, profile = businessProfileEntry()) {
  return validateSupportAnswer(reply, {
    evidence: { entries: [], businessProfiles: { entries: [profile] } },
    plans,
  });
}

function validateDirectory(reply: string, directoryEntryValue = directoryEntry()) {
  return validateSupportAnswer(reply, {
    evidence: {
      entries: [],
      directory: { entries: [directoryEntryValue], totalOpen: 1 },
    },
    plans,
  });
}

describe("validateSupportAnswer", () => {
  it("accepts prices, phones and times present in the evidence", () => {
    const result = validate(
      "En Taqueria Casa Rosa hay tacos al pastor a $120.00 MXN. Llama al +52 55 1234 5678. Abre de 9:00 a 18:00.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("accepts plan prices from the plan catalog", () => {
    const result = validate("El plan Comercios & Catálogo cuesta $149.00 MXN.", []);

    expect(result.valid).toBe(true);
  });

  it("accepts a price present only in the OCR text", () => {
    const result = validate("La promo es $99.00 MXN.", [
      entry({ ocrText: "2x1 los viernes $99.00" }),
    ]);

    expect(result.valid).toBe(true);
  });

  it("accepts a phone without the country code", () => {
    const result = validate("Llama al 55 1234 5678.", [entry()]);

    expect(result.valid).toBe(true);
  });

  it("rejects an invented price", () => {
    const result = validate("Cuesta $99.00 MXN.", [entry()]);

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("price:99");
  });

  it("rejects an invented phone", () => {
    const result = validate("Llama al +52 55 9999 9999.", [entry()]);

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("phone:525599999999");
  });

  it("rejects an invented time", () => {
    const result = validate("Abre a las 20:00.", [entry()]);

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:20:00");
  });

  it("strips an invalid time without discarding the remaining answer", () => {
    const reply = "Tacos El Profe vende tacos a $120.00 MXN y cierra a las 20:00.";

    expect(stripInvalidTimes(reply, ["time:20:00"])).toBe(
      "Tacos El Profe vende tacos a $120.00 MXN.",
    );
    expect(stripInvalidTimes(reply, ["price:99"])).toBe(reply);
  });

  it("accepts directory hours, the current local time and the closing time", () => {
    const result = validateDirectory(
      "Tacos El Profe está abierto ahora. Son las 12:00 y cierra a las 15:00; su horario es de 9:00 a 15:00. Llama al +52 55 1234 5678.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("accepts directory hours and closing time in 12-hour format", () => {
    const result = validateDirectory(
      "Tacos El Profe está abierto ahora. Cierra a las 3:00 PM; su horario es de 9:00 AM a 3:00 PM.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("rejects a 12-hour directory closing time that is not in the evidence", () => {
    const result = validateDirectory("Tacos El Profe cierra a las 6:00 PM.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:18:00");
  });

  it("rejects a directory closing time that is not in the evidence", () => {
    const result = validateDirectory("Tacos El Profe cierra a las 18:00.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:18:00");
  });

  it("rejects a directory opening time that is not in the evidence", () => {
    const result = validateDirectory("Tacos El Profe abre a las 8:00.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:8:00");
  });

  it("rejects an invented directory phone", () => {
    const result = validateDirectory("Llama a Tacos El Profe al +52 55 9999 9999.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("phone:525599999999");
  });

  it("accepts product and service prices from the business profile", () => {
    const result = validateBusinessProfile(
      "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN y Entrega a domicilio desde $50.00 MXN.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("rejects an invented business-profile product price", () => {
    const result = validateBusinessProfile("El Pastel de chocolate cuesta $300.00 MXN.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("price:300");
  });

  it("rejects an invented business-profile service price", () => {
    const result = validateBusinessProfile("La Entrega a domicilio cuesta $80.00 MXN.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("price:80");
  });

  it("accepts business-profile contact, hours and current local time", () => {
    const result = validateBusinessProfile(
      "Repostería La Dulce, Calle Reforma 10, +52 55 1234 5678, abre de 9:00 a 15:00; son las 12:00.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("accepts business-profile hours in 12-hour format with a. m. and p. m.", () => {
    const result = validateBusinessProfile(
      "Repostería La Dulce abre de 9:00 a. m. a 3:00 p. m.; son las 12:00.",
    );

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("normalizes noon and midnight in 12-hour business-profile replies", () => {
    const noon = validateBusinessProfile(
      "Repostería La Dulce cierra a las 12:00 PM.",
      businessProfileEntry({ closesAt: "12:00" }),
    );

    expect(noon.valid).toBe(true);

    const midnight = validateBusinessProfile(
      "Repostería La Dulce cierra a las 12:00 AM.",
      businessProfileEntry({ closesAt: "00:00" }),
    );

    expect(midnight.valid).toBe(true);
  });

  it("rejects an invented 12-hour business-profile time", () => {
    const result = validateBusinessProfile("Repostería La Dulce cierra a las 8:00 PM.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:20:00");
  });

  it("rejects an invented business-profile time", () => {
    const result = validateBusinessProfile("Repostería La Dulce cierra a las 18:00.");

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("time:18:00");
  });

  it("accepts the directory business id from the evidence", () => {
    const result = validateDirectory("El negocio biz-open está abierto ahora.");

    expect(result.valid).toBe(true);
  });

  it("rejects a plan price that is not in the catalog", () => {
    const result = validate("Cuesta $99.00 MXN.", []);

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("price:99");
  });

  it("accepts an answer with no numeric facts", () => {
    const result = validate("No tengo datos de ese negocio. Contacta soporte humano.", []);

    expect(result.valid).toBe(true);
  });

  it("ignores numbers without a currency marker", () => {
    const result = validate("Hay 2x1 los viernes y atención en 2026.", [entry()]);

    expect(result.valid).toBe(true);
  });

  it("does not mistake a date for a phone number", () => {
    const result = validate("Disponible desde 2026-12-03 a las 9:00.", [entry()]);

    expect(result.valid).toBe(true);
  });

  it("rejects an invented business identifier", () => {
    const result = validate(
      "Te recomiendo Negocio Fantasma, id a1b2c3d4-e5f6-4789-8abc-def012345678.",
      [entry()],
    );

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("business-id:a1b2c3d4-e5f6-4789-8abc-def012345678");
  });

  it("accepts a business identifier present in the evidence without treating it as a phone", () => {
    const id = "a1b2c3d4-e5f6-4789-8abc-def012345678";
    const result = validate(`El negocio id ${id}.`, [entry({ businessId: id })]);

    expect(result.valid).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it("rejects an invented short phone", () => {
    const result = validate("Llama al 999 8888.", [entry()]);

    expect(result.valid).toBe(false);
    expect(result.violations).toContain("phone:9998888");
  });

  it("accepts a short phone present in the evidence", () => {
    const result = validate("Llama al 555 1234.", [entry({ businessPhone: "555-1234" })]);

    expect(result.valid).toBe(true);
  });

  it("does not mistake a year range for a phone number", () => {
    const result = validate("Trabaja desde 2024-2026.", [entry()]);

    expect(result.valid).toBe(true);
  });
});
