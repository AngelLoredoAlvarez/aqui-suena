import {
  validateBusinessCategorySelection,
  validateBusinessDetails,
} from "@aqui-suena/ui/business-registration/rules/business-registration-validation";
import type { BusinessDetailsDraft } from "@aqui-suena/ui/business-registration/types";
import { describe, expect, it } from "vitest";

function details(overrides: Partial<BusinessDetailsDraft> = {}): BusinessDetailsDraft {
  return {
    name: "Casa Rosa",
    phone: "4871078749",
    phoneCountry: "MX",
    whatsapp: "",
    whatsappCountry: "MX",
    address: "Calle Hidalgo 214",
    weeklyHours: [{ day: 1, open: "09:00", close: "18:00" }],
    specialHours: [],
    delivery: false,
    deliveryPricing: "free",
    deliveryConditions: [],
    deliveryConditionOther: "",
    ownsMedia: true,
    offersEmergency24h: false,
    offers24hService: false,
    ...overrides,
  };
}

describe("validateBusinessCategorySelection", () => {
  it("accepts a complete classification", () => {
    expect(
      validateBusinessCategorySelection({
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({});

    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({});
  });

  it("requires a registration category", () => {
    expect(
      validateBusinessCategorySelection({
        category: null,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ category: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "other",
        subcategory: null,
        categoryOther: "otra cosa",
        subcategoryOther: null,
      }),
    ).toEqual({ category: "required" });
  });

  it("requires a subcategory for trades and professional services", () => {
    expect(
      validateBusinessCategorySelection({
        category: "trades",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });

    expect(
      validateBusinessCategorySelection({
        category: "professional",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toEqual({ subcategory: "required" });
  });
});

describe("validateBusinessDetails", () => {
  it("accepts a complete details draft", () => {
    expect(validateBusinessDetails(details())).toEqual({});
  });

  it("requires a valid name", () => {
    expect(validateBusinessDetails(details({ name: "  " }))).toEqual({ name: "required" });
    expect(validateBusinessDetails(details({ name: "Casa Rosa 24" }))).toEqual({
      name: "invalid",
    });
  });

  it("requires a valid phone", () => {
    expect(validateBusinessDetails(details({ phone: "  " }))).toEqual({ phone: "required" });
    expect(validateBusinessDetails(details({ phone: "487107" }))).toEqual({ phone: "invalid" });
    expect(validateBusinessDetails(details({ phone: "48710787490" }))).toEqual({
      phone: "invalid",
    });
    expect(validateBusinessDetails(details({ phone: "487#1078749" }))).toEqual({
      phone: "invalid",
    });
  });

  it("accepts formatted phones within the digit budget", () => {
    expect(validateBusinessDetails(details({ phone: "(487) 107-8749" }))).toEqual({});
    expect(validateBusinessDetails(details({ phone: "+52 487 107 87" }))).toEqual({});
  });

  it("validates an optional whatsapp number", () => {
    expect(validateBusinessDetails(details({ whatsapp: "" })).whatsapp).toBeUndefined();
    expect(validateBusinessDetails(details({ whatsapp: "123" }))).toEqual({ whatsapp: "invalid" });
    expect(validateBusinessDetails(details({ whatsapp: "4871078749" }))).toEqual({});
  });

  it("requires an address", () => {
    expect(validateBusinessDetails(details({ address: " " }))).toEqual({ address: "required" });
  });

  it("validates the weekly schedule", () => {
    expect(validateBusinessDetails(details({ weeklyHours: [] }))).toEqual({});
    expect(
      validateBusinessDetails(
        details({ weeklyHours: [{ day: 7, open: "09:00", close: "18:00" }] }),
      ),
    ).toEqual({ weeklyHours: "invalid" });
    expect(
      validateBusinessDetails(
        details({ weeklyHours: [{ day: 1, open: "18:00", close: "18:00" }] }),
      ),
    ).toEqual({ weeklyHours: "invalid" });
    expect(
      validateBusinessDetails(
        details({ weeklyHours: [{ day: 1.5, open: "09:00", close: "18:00" }] }),
      ),
    ).toEqual({ weeklyHours: "invalid" });
  });

  it("validates the special schedule", () => {
    expect(
      validateBusinessDetails(
        details({
          specialHours: [{ date: "2026-12-25", label: "Navidad", closed: true, ranges: [] }],
        }),
      ),
    ).toEqual({});

    expect(
      validateBusinessDetails(
        details({
          specialHours: [
            {
              date: "2026-12-24",
              label: "Nochebuena",
              closed: false,
              ranges: [{ open: "09:00", close: "14:00" }],
            },
          ],
        }),
      ),
    ).toEqual({});
  });

  it("rejects special schedule entries without a label, date, ranges or unique dates", () => {
    const special = { date: "2026-12-25", label: "Navidad", closed: true, ranges: [] };

    expect(validateBusinessDetails(details({ specialHours: [{ ...special, label: "" }] }))).toEqual(
      { specialHours: "invalid" },
    );
    expect(
      validateBusinessDetails(details({ specialHours: [{ ...special, date: "2026-02-30" }] })),
    ).toEqual({ specialHours: "invalid" });
    expect(validateBusinessDetails(details({ specialHours: [special, special] }))).toEqual({
      specialHours: "invalid",
    });
    expect(
      validateBusinessDetails(
        details({ specialHours: [{ ...special, closed: false, ranges: [] }] }),
      ),
    ).toEqual({ specialHours: "invalid" });
    expect(
      validateBusinessDetails(
        details({
          specialHours: [
            { ...special, closed: false, ranges: [{ open: "09:00", close: "09:00" }] },
          ],
        }),
      ),
    ).toEqual({ specialHours: "invalid" });
  });

  it("requires delivery conditions only for paid delivery", () => {
    expect(validateBusinessDetails(details({ delivery: true, deliveryPricing: "free" }))).toEqual(
      {},
    );
    expect(validateBusinessDetails(details({ delivery: true, deliveryPricing: "paid" }))).toEqual({
      deliveryConditions: "required",
    });

    expect(
      validateBusinessDetails(
        details({
          delivery: true,
          deliveryPricing: "paid",
          deliveryConditions: ["distance"],
        }),
      ),
    ).toEqual({});
  });

  it("rejects unknown delivery conditions and an unexplained other condition", () => {
    expect(
      validateBusinessDetails(
        details({
          delivery: true,
          deliveryPricing: "paid",
          deliveryConditions: ["bogus" as BusinessDetailsDraft["deliveryConditions"][number]],
        }),
      ),
    ).toEqual({ deliveryConditions: "invalid" });

    expect(
      validateBusinessDetails(
        details({
          delivery: true,
          deliveryPricing: "paid",
          deliveryConditions: ["other"],
          deliveryConditionOther: "  ",
        }),
      ),
    ).toEqual({ deliveryConditions: "invalid" });

    expect(
      validateBusinessDetails(
        details({
          delivery: true,
          deliveryPricing: "paid",
          deliveryConditions: ["other"],
          deliveryConditionOther: "Solo a domicilio",
        }),
      ),
    ).toEqual({});
  });

  it("requires ownership confirmation for the media", () => {
    expect(validateBusinessDetails(details({ ownsMedia: false }))).toEqual({
      ownsMedia: "required",
    });
  });
});
