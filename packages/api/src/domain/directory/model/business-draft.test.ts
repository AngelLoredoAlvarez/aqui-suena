import {
  type BusinessProductAllergen,
  normalizeBusinessDraft,
} from "@aqui-suena/api/domain/directory/model/business-draft";
import { describe, expect, it } from "vitest";

const emptyDetails = {
  name: "",
  phone: "",
  phoneCountry: "MX",
  whatsapp: "",
  whatsappCountry: "MX",
  address: "",
  weeklyHours: [],
  specialHours: [],
  delivery: false,
  deliveryPricing: "free" as const,
  deliveryConditions: [],
  deliveryConditionOther: "",
  ownsMedia: false,
  offersEmergency24h: false,
  offers24hService: false,
};

const emptyCatalog = {
  products: [],
  services: [],
  workEntries: [],
  workPhotos: { ownsMedia: false },
};

const plan = {
  planId: "trades" as const,
  billingPeriod: "monthly" as const,
};

const flyer = {
  ownsMedia: false,
} as const;

const foodProduct = {
  id: "product-1",
  name: "  Hot cakes (3 pz)  ",
  priceCents: 3000,
  description: "  Miel maple  ",
  ingredients: [" Harina ", "Harina", "Huevo"],
  allergens: ["gluten", "gluten", "egg"] as BusinessProductAllergen[],
  partCode: " BD-1245 ",
  brand: " Frenotec ",
  condition: "new" as const,
  warranty: " 6 meses ",
  compatibility: ["Nissan Versa", "Nissan Versa"],
  ownsMedia: true,
};

describe("normalizeBusinessDraft", () => {
  it("keeps a consistent classification", () => {
    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "electrician",
          categoryOther: null,
          subcategoryOther: null,
        },
        details: { ...emptyDetails, name: "Casa Rosa" },
        plan,
        flyer,
        catalog: emptyCatalog,
      }),
    ).toEqual({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: { ...emptyDetails, name: "Casa Rosa" },
      plan,
      flyer,
      catalog: emptyCatalog,
    });
  });

  it("drops incompatible category and subtype values", () => {
    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "electrician",
          categoryOther: "stale",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
        catalog: emptyCatalog,
      }).classification,
    ).toEqual({
      category: "trades",
      subcategory: "electrician",
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "food",
          subcategory: "electrician",
          categoryOther: "stale",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
        catalog: emptyCatalog,
      }).classification,
    ).toEqual({
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "other",
          subcategory: "electrician",
          categoryOther: "Librería",
          subcategoryOther: "stale",
        },
        details: emptyDetails,
        plan,
        flyer,
        catalog: emptyCatalog,
      }).classification,
    ).toEqual({
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });

    expect(
      normalizeBusinessDraft({
        classification: {
          category: "trades",
          subcategory: "other-trade",
          categoryOther: null,
          subcategoryOther: "Herrería",
        },
        details: emptyDetails,
        plan,
        flyer,
        catalog: emptyCatalog,
      }).classification,
    ).toEqual({
      category: "trades",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    });
  });

  it("keeps each 24-hour service flag only for its matching category kind", () => {
    const service = normalizeBusinessDraft({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
      catalog: emptyCatalog,
    });

    expect(service.details.offersEmergency24h).toBe(true);
    expect(service.details.offers24hService).toBe(false);

    const commerce = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
      catalog: emptyCatalog,
    });

    expect(commerce.details.offersEmergency24h).toBe(false);
    expect(commerce.details.offers24hService).toBe(true);

    const other = normalizeBusinessDraft({
      classification: {
        category: "other",
        subcategory: null,
        categoryOther: "Librería",
        subcategoryOther: null,
      },
      details: {
        ...emptyDetails,
        offersEmergency24h: true,
        offers24hService: true,
      },
      plan,
      flyer,
      catalog: emptyCatalog,
    });

    expect(other.details.offersEmergency24h).toBe(false);
    expect(other.details.offers24hService).toBe(false);
  });

  it("keeps the flyer ownership declaration in the flyer section", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan,
      flyer: { ownsMedia: true },
      catalog: emptyCatalog,
    });

    expect(normalized.flyer).toEqual({ ownsMedia: true });
  });

  it("keeps normalized food products and clears other catalog sections for commerce", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer,
      catalog: {
        products: [foodProduct],
        services: [
          {
            id: "service-1",
            name: "Servicio",
            description: "Descripción",
            modality: "online",
            priceCents: null,
          },
        ],
        workEntries: [
          {
            id: "work-1",
            title: "Trabajo",
            description: "Trabajo",
            serviceId: null,
          },
        ],
        workPhotos: { ownsMedia: true },
      },
    });

    expect(normalized.catalog).toEqual({
      products: [
        {
          id: "product-1",
          name: "Hot cakes (3 pz)",
          priceCents: 3000,
          description: "Miel maple",
          ingredients: ["Harina", "Huevo"],
          allergens: ["gluten", "egg"],
          partCode: "",
          brand: "",
          condition: null,
          warranty: "",
          compatibility: [],
          ownsMedia: true,
        },
      ],
      services: [],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    });
  });

  it("keeps auto-parts fields and clears food fields for auto-parts products", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "auto-parts",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer,
      catalog: {
        ...emptyCatalog,
        products: [{ ...foodProduct, condition: null }],
      },
    });

    expect(normalized.catalog.products[0]).toMatchObject({
      ingredients: [],
      allergens: [],
      partCode: "BD-1245",
      brand: "Frenotec",
      condition: "new",
      warranty: "6 meses",
      compatibility: ["Nissan Versa"],
    });
  });

  it("clears template-specific fields for generic products", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "hardware",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer,
      catalog: {
        ...emptyCatalog,
        products: [foodProduct],
      },
    });

    expect(normalized.catalog.products[0]).toMatchObject({
      ingredients: [],
      allergens: [],
      partCode: "",
      brand: "",
      condition: null,
      warranty: "",
      compatibility: [],
    });
  });

  it("keeps services only for professional giros and work entries for other service giros", () => {
    const catalog = {
      products: [foodProduct],
      services: [
        {
          id: "service-1",
          name: "  Elaboración de contratos ",
          description: "  Contratos civiles ",
          modality: "online" as const,
          priceCents: 250000,
        },
      ],
      workEntries: [
        {
          id: "work-1",
          title: "  Cableado completo ",
          description: "  Cableado completo ",
          serviceId: " service-1 ",
        },
      ],
      workPhotos: { ownsMedia: true },
    };

    const professional = normalizeBusinessDraft({
      classification: {
        category: "professional",
        subcategory: "lawyer",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer,
      catalog,
    });

    expect(professional.catalog).toEqual({
      products: [],
      services: [
        {
          id: "service-1",
          name: "Elaboración de contratos",
          description: "Contratos civiles",
          modality: "online",
          priceCents: null,
        },
      ],
      workEntries: [],
      workPhotos: { ownsMedia: false },
    });

    const trades = normalizeBusinessDraft({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer,
      catalog,
    });

    expect(trades.catalog).toEqual({
      products: [],
      services: [
        {
          id: "service-1",
          name: "Elaboración de contratos",
          description: "Contratos civiles",
          modality: null,
          priceCents: 250000,
        },
      ],
      workEntries: [
        {
          id: "work-1",
          title: "Cableado completo",
          description: "Cableado completo",
          serviceId: "service-1",
        },
      ],
      workPhotos: { ownsMedia: true },
    });
  });

  it("clears work entry service links that do not belong to the selected services", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer,
      catalog: {
        ...emptyCatalog,
        services: [
          {
            id: "service-1",
            name: "Instalación de lámparas LED",
            description: "",
            modality: null,
            priceCents: null,
          },
        ],
        workEntries: [
          {
            id: "work-1",
            title: "Lámparas LED en local",
            description: "Instalación completa",
            serviceId: "missing-service",
          },
          {
            id: "work-2",
            title: "Lámparas LED en casa",
            description: "Instalación completa",
            serviceId: "service-1",
          },
        ],
      },
    });

    expect(normalized.catalog.workEntries.map((entry) => entry.serviceId)).toEqual([
      null,
      "service-1",
    ]);
  });

  it("keeps at most three work entries linked to the same service", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "trades",
        subcategory: "electrician",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer,
      catalog: {
        ...emptyCatalog,
        services: [
          {
            id: "service-1",
            name: "Instalación de lámparas LED",
            description: "",
            modality: null,
            priceCents: null,
          },
        ],
        workEntries: [1, 2, 3, 4].map((index) => ({
          id: `work-${index}`,
          title: `Trabajo ${index}`,
          description: "Instalación de lámparas",
          serviceId: "service-1",
        })),
      },
    });

    expect(normalized.catalog.workEntries.map((entry) => entry.serviceId)).toEqual([
      "service-1",
      "service-1",
      "service-1",
      null,
    ]);
  });

  it("defaults professional service modality when missing", () => {
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "professional",
        subcategory: "lawyer",
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "trades", billingPeriod: "annual" },
      flyer,
      catalog: {
        ...emptyCatalog,
        services: [
          {
            id: "service-1",
            name: "Asesoría",
            description: "Descripción",
            modality: null,
            priceCents: null,
          },
        ],
      },
    });

    expect(normalized.catalog.services[0]?.modality).toBe("in-person");
  });

  it("clears the catalog for community or unselected plans", () => {
    const base = {
      classification: {
        category: "food" as const,
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      flyer,
      catalog: { ...emptyCatalog, products: [foodProduct] },
    };

    expect(
      normalizeBusinessDraft({ ...base, plan: { planId: "community", billingPeriod: "annual" } })
        .catalog,
    ).toEqual(emptyCatalog);
    expect(
      normalizeBusinessDraft({ ...base, plan: { planId: null, billingPeriod: "annual" } }).catalog,
    ).toEqual(emptyCatalog);
  });

  it("enforces plan quotas during normalization", () => {
    const products = Array.from({ length: 51 }, (_, index) => ({
      ...foodProduct,
      id: `product-${index}`,
    }));
    const normalized = normalizeBusinessDraft({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: emptyDetails,
      plan: { planId: "commerce", billingPeriod: "annual" },
      flyer,
      catalog: { ...emptyCatalog, products },
    });

    expect(normalized.catalog.products).toHaveLength(50);
  });
});
