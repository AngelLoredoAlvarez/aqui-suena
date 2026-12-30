import {
  ALL_SUBCATEGORIES,
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_ORDER,
  classificationProblem,
  subcategoriesFor,
} from "@aqui-suena/api/domain/directory/contracts/categories";
import {
  addPhotoInputSchema,
  businessCategorySchema,
  capProducts,
  createProductInputSchema,
  deriveListingOpen,
  isOpenNow,
  listingInputSchema,
  nextOpeningTime,
  parseBusinessCategory,
  parseBusinessSubcategory,
} from "@aqui-suena/api/domain/directory/contracts/listing";
import { DataIntegrityError } from "@aqui-suena/api/shared/domain-error";
import { parse } from "valibot";
import { describe, expect, it } from "vitest";

describe("businessCategorySchema", () => {
  it("accepts a known category", () => {
    expect(parse(businessCategorySchema, "food")).toBe("food");
  });

  it("rejects an unknown category", () => {
    expect(() => parse(businessCategorySchema, "random")).toThrow();
  });
});

describe("parseBusinessCategory", () => {
  it.each(BUSINESS_CATEGORIES)("accepts the valid category %s", (category) => {
    expect(parseBusinessCategory(category)).toBe(category);
  });

  it.each(["restaurant", "", "FOOD", "retail", "services"])(
    "rejects the unknown category %s",
    (value) => {
      expect(() => parseBusinessCategory(value)).toThrow(DataIntegrityError);
    },
  );

  it.each([null, 7, {}])("rejects the non-string value %s", (value) => {
    expect(() => parseBusinessCategory(value)).toThrow(DataIntegrityError);
  });

  it("carries the field and the offending value", () => {
    let thrown: unknown;
    try {
      parseBusinessCategory("restaurant");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(DataIntegrityError);
    expect(thrown).toMatchObject({ field: "category", value: "restaurant" });
  });
});

describe("business taxonomy", () => {
  it("offers the giros and the subcategories from the design", () => {
    expect(BUSINESS_CATEGORY_ORDER).toEqual([
      "food",
      "beverages",
      "health",
      "auto-parts",
      "hardware",
      "computing",
      "clothing",
      "beauty",
      "trades",
      "professional",
      "other",
    ]);
    expect(subcategoriesFor("trades")).toHaveLength(14);
    expect(subcategoriesFor("professional")).toHaveLength(13);
    expect(subcategoriesFor("health")).toEqual(["dentist"]);
    expect(ALL_SUBCATEGORIES).toHaveLength(28);
  });

  it.each(ALL_SUBCATEGORIES)("accepts the valid subcategory %s", (subcategory) => {
    expect(parseBusinessSubcategory(subcategory)).toBe(subcategory);
  });

  it("rejects an unknown subcategory with its field", () => {
    let thrown: unknown;

    try {
      parseBusinessSubcategory("astronaut");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(DataIntegrityError);
    expect(thrown).toMatchObject({ field: "subcategory", value: "astronaut" });
  });
});

describe("classificationProblem", () => {
  it("accepts a complete classification", () => {
    expect(
      classificationProblem({
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      }),
    ).toBeNull();
  });

  it("requires a subcategory for trades and professional", () => {
    expect(classificationProblem({ category: "trades" })).toMatch(/requires a subcategory/);
    expect(classificationProblem({ category: "professional" })).toMatch(/requires a subcategory/);
  });

  it("rejects a subcategory that belongs to another giro", () => {
    expect(classificationProblem({ category: "trades", subcategory: "lawyer" })).toMatch(
      /does not accept the subcategory/,
    );
  });

  it("requires the free text for other and for the other subcategories", () => {
    expect(classificationProblem({ category: "other" })).toMatch(/requires its free text/);
    expect(classificationProblem({ category: "trades", subcategory: "other-trade" })).toMatch(
      /requires its free text/,
    );
    expect(classificationProblem({ category: "other", categoryOther: "Miscelánea" })).toBeNull();
    expect(
      classificationProblem({
        category: "professional",
        subcategory: "other-professional",
        subcategoryOther: "Traducción",
      }),
    ).toBeNull();
  });

  it("rejects free text on a concrete category", () => {
    expect(classificationProblem({ category: "food", categoryOther: "Miscelánea" })).toMatch(
      /does not accept a free-text category/,
    );
    expect(
      classificationProblem({
        category: "trades",
        subcategory: "electrician",
        subcategoryOther: "X",
      }),
    ).toMatch(/only belongs to the other subcategories/);
  });
});

describe("listingInputSchema", () => {
  const valid = {
    name: "Desayunos Casa Rosa",
    category: "food",
    timezone: "America/Mexico_City",
    delivery: true,
    hours: [{ day: 1, openMinute: 480, closeMinute: 900 }],
  };

  it("accepts a valid listing", () => {
    expect(parse(listingInputSchema, valid)).toEqual(valid);
  });

  it("rejects empty name", () => {
    expect(() => parse(listingInputSchema, { ...valid, name: "" })).toThrow();
  });

  it("rejects invalid timezone (empty)", () => {
    expect(() => parse(listingInputSchema, { ...valid, timezone: "" })).toThrow();
  });

  it("rejects an invalid IANA timezone", () => {
    expect(() => parse(listingInputSchema, { ...valid, timezone: "Foo/Bar" })).toThrow();
  });

  it("rejects day out of range", () => {
    expect(() =>
      parse(listingInputSchema, { ...valid, hours: [{ day: 7, openMinute: 0, closeMinute: 60 }] }),
    ).toThrow();
  });

  it("rejects minute out of range", () => {
    expect(() =>
      parse(listingInputSchema, {
        ...valid,
        hours: [{ day: 1, openMinute: 0, closeMinute: 1500 }],
      }),
    ).toThrow();
  });
});

describe("createProductInputSchema", () => {
  it("accepts a valid product", () => {
    expect(parse(createProductInputSchema, { name: "Taco", price: 2500 })).toEqual({
      name: "Taco",
      price: 2500,
    });
  });

  it("rejects non-positive price", () => {
    expect(() => parse(createProductInputSchema, { name: "Taco", price: 0 })).toThrow();
    expect(() => parse(createProductInputSchema, { name: "Taco", price: -1 })).toThrow();
  });

  it("rejects non-integer price", () => {
    expect(() => parse(createProductInputSchema, { name: "Taco", price: 25.5 })).toThrow();
  });
});

describe("addPhotoInputSchema", () => {
  it("accepts a valid photo linked to media", () => {
    expect(parse(addPhotoInputSchema, { kind: "flyer", mediaId: "med-1" })).toEqual({
      kind: "flyer",
      mediaId: "med-1",
    });
  });

  it("rejects an unknown kind", () => {
    expect(() => parse(addPhotoInputSchema, { kind: "banner", mediaId: "med-1" })).toThrow();
  });

  it("rejects an empty media id", () => {
    expect(() => parse(addPhotoInputSchema, { kind: "flyer", mediaId: "" })).toThrow();
  });
});

describe("listingInputSchema — additional guards", () => {
  const valid = {
    name: "Desayunos Casa Rosa",
    category: "food" as const,
    timezone: "America/Mexico_City",
    delivery: true,
    hours: [{ day: 1, openMinute: 480, closeMinute: 900 }],
  };

  it("rejects an empty hours range (open === close)", () => {
    expect(() =>
      parse(listingInputSchema, {
        ...valid,
        hours: [{ day: 1, openMinute: 480, closeMinute: 480 }],
      }),
    ).toThrow();
  });

  it("rejects an invalid email", () => {
    expect(() => parse(listingInputSchema, { ...valid, email: "not-an-email" })).toThrow();
  });

  it("accepts a valid email", () => {
    expect(parse(listingInputSchema, { ...valid, email: "a@b.com" })).toMatchObject({
      email: "a@b.com",
    });
  });

  it("accepts an E.164 phone", () => {
    expect(parse(listingInputSchema, { ...valid, phone: "+5215512345678" })).toMatchObject({
      phone: "+5215512345678",
    });
  });

  it.each([
    "",
    "5512345678",
    "+52 55 1234 5678",
    "+05215512345678",
    "+1234567890123456",
    "not-a-phone",
  ])("rejects non-E.164 phone %s", (phone) => {
    expect(() => parse(listingInputSchema, { ...valid, phone })).toThrow();
  });
});

describe("listingInputSchema — categoryOther", () => {
  const valid = {
    name: "Desayunos Casa Rosa",
    category: "food" as const,
    timezone: "America/Mexico_City",
    delivery: true,
    hours: [{ day: 1, openMinute: 480, closeMinute: 900 }],
  };

  it("keeps categoryOther when provided", () => {
    const result = parse(listingInputSchema, {
      ...valid,
      category: "other",
      categoryOther: "Miscelánea",
    });

    expect(result).toMatchObject({ category: "other", categoryOther: "Miscelánea" });
  });

  it("allows omitting categoryOther", () => {
    const result = parse(listingInputSchema, { ...valid, category: "food" });

    expect(result.categoryOther).toBeUndefined();
  });

  it("rejects an empty categoryOther", () => {
    expect(() =>
      parse(listingInputSchema, { ...valid, category: "other", categoryOther: "" }),
    ).toThrow();
  });
});

describe("listingInputSchema — classification", () => {
  const valid = {
    name: "Desayunos Casa Rosa",
    category: "food" as const,
    timezone: "America/Mexico_City",
    delivery: true,
    hours: [{ day: 1, openMinute: 480, closeMinute: 900 }],
  };

  it("accepts trades with its subcategory", () => {
    expect(
      parse(listingInputSchema, {
        ...valid,
        category: "trades",
        subcategory: "electrician",
      }),
    ).toMatchObject({ category: "trades", subcategory: "electrician" });
  });

  it("rejects trades without a subcategory", () => {
    expect(() => parse(listingInputSchema, { ...valid, category: "trades" })).toThrow();
  });

  it("rejects a subcategory from another giro", () => {
    expect(() =>
      parse(listingInputSchema, { ...valid, category: "trades", subcategory: "lawyer" }),
    ).toThrow();
  });

  it("accepts other with its free text", () => {
    expect(
      parse(listingInputSchema, { ...valid, category: "other", categoryOther: "Miscelánea" }),
    ).toMatchObject({ category: "other", categoryOther: "Miscelánea" });
  });

  it("rejects other without its free text", () => {
    expect(() => parse(listingInputSchema, { ...valid, category: "other" })).toThrow();
  });
});

describe("deriveListingOpen", () => {
  const listing = {
    name: "Desayunos Casa Rosa",
    category: "food" as const,
    timezone: "America/Mexico_City",
    delivery: true,
    hours: [{ day: 1, openMinute: 8 * 60, closeMinute: 20 * 60 }],
  };

  it("returns true when now is within open hours", () => {
    expect(deriveListingOpen(listing, new Date("2026-10-26T10:00:00-06:00"))).toBe(true);
  });

  it("returns false when now is outside open hours", () => {
    expect(deriveListingOpen(listing, new Date("2026-10-26T23:00:00-06:00"))).toBe(false);
  });
});

describe("capProducts", () => {
  const products = Array.from({ length: 150 }, (_, i) => ({ name: `p${i}`, price: 100 }));

  it("caps at plan limit (premium = 50)", () => {
    expect(capProducts(products, "commerce")).toHaveLength(50);
  });

  it("returns empty for free (cap = 0)", () => {
    expect(capProducts(products, "community")).toHaveLength(0);
  });

  it("does not mutate the input (hidden, not deleted)", () => {
    const input = [...products];

    capProducts(input, "commerce");

    expect(input).toHaveLength(150);
  });

  it("returns a new array (no aliasing)", () => {
    const result = capProducts(products, "commerce");

    expect(result).not.toBe(products);
  });
});

describe("isOpenNow", () => {
  const monday10 = new Date("2026-10-26T10:00:00-06:00");
  const monday23 = new Date("2026-10-26T23:00:00-06:00");

  const hours = [{ day: 1, openMinute: 8 * 60, closeMinute: 20 * 60 }];

  it("returns true when now is within open hours", () => {
    expect(isOpenNow(hours, "America/Mexico_City", monday10)).toBe(true);
  });

  it("returns false when now is outside open hours", () => {
    expect(isOpenNow(hours, "America/Mexico_City", monday23)).toBe(false);
  });

  it("returns false when no hours for that day", () => {
    expect(isOpenNow(hours, "America/Mexico_City", new Date("2026-10-27T10:00:00-06:00"))).toBe(
      false,
    );
  });

  it("returns true during the first half of an overnight range", () => {
    // Saturday 22:30 CST — bar open Sat 22:00 -> Sun 02:00
    const sat2230 = new Date("2026-10-24T22:30:00-06:00");
    const overnight = [{ day: 6, openMinute: 22 * 60, closeMinute: 2 * 60 }];
    expect(isOpenNow(overnight, "America/Mexico_City", sat2230)).toBe(true);
  });

  it("returns true during the second half of an overnight range", () => {
    // Sunday 01:00 CST
    const sun0100 = new Date("2026-10-25T01:00:00-06:00");
    const overnight = [{ day: 6, openMinute: 22 * 60, closeMinute: 2 * 60 }];
    expect(isOpenNow(overnight, "America/Mexico_City", sun0100)).toBe(true);
  });

  it("returns false outside an overnight range", () => {
    // Sunday 03:00 CST
    const sun0300 = new Date("2026-10-25T03:00:00-06:00");
    const overnight = [{ day: 6, openMinute: 22 * 60, closeMinute: 2 * 60 }];
    expect(isOpenNow(overnight, "America/Mexico_City", sun0300)).toBe(false);
  });
});

describe("nextOpeningTime", () => {
  const hours = [{ day: 1, openMinute: 8 * 60, closeMinute: 20 * 60 }];

  it("returns today's opening time when it is still ahead", () => {
    expect(
      nextOpeningTime(hours, "America/Mexico_City", new Date("2026-10-26T07:00:00-06:00")),
    ).toBe("8:00 AM");
  });

  it("returns the next week's opening time after closing", () => {
    expect(
      nextOpeningTime(hours, "America/Mexico_City", new Date("2026-10-26T21:00:00-06:00")),
    ).toBe("8:00 AM");
  });

  it("returns the next opening across days", () => {
    expect(
      nextOpeningTime(hours, "America/Mexico_City", new Date("2026-10-30T23:00:00-06:00")),
    ).toBe("8:00 AM");
  });

  it("picks the next range on the same day", () => {
    const split = [
      { day: 1, openMinute: 8 * 60, closeMinute: 12 * 60 },
      { day: 1, openMinute: 16 * 60, closeMinute: 20 * 60 },
    ];

    expect(
      nextOpeningTime(split, "America/Mexico_City", new Date("2026-10-26T13:00:00-06:00")),
    ).toBe("4:00 PM");
  });

  it("returns null without weekly hours", () => {
    expect(
      nextOpeningTime([], "America/Mexico_City", new Date("2026-10-26T13:00:00-06:00")),
    ).toBeNull();
  });
});
