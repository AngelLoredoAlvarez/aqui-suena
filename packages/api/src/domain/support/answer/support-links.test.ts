import type { PlanId } from "@aqui-suena/api/domain/plans/entitlements";
import type {
  SupportBusinessProfileEntry,
  SupportDirectoryEntry,
  SupportEvidenceEntry,
  SupportEvidencePack,
} from "@aqui-suena/api/domain/support/answer/support-evidence";
import {
  buildBusinessProfileLinks,
  buildProductBusinessLinks,
  buildSupportLinks,
  citedDirectoryEntries,
  citedEntries,
  type SupportLink,
} from "@aqui-suena/api/domain/support/answer/support-links";
import { describe, expect, it } from "vitest";

function entry(
  businessId: string,
  overrides: Partial<SupportEvidenceEntry> = {},
): SupportEvidenceEntry {
  return {
    mediaId: `med-${businessId}`,
    businessId,
    businessName: businessId,
    businessCategory: "food",
    businessAddress: null,
    businessPhone: null,
    planId: "community" as PlanId,
    kind: "flyer",
    document: "evidence",
    ocrText: null,
    caption: null,
    productId: null,
    flyerId: null,
    photoId: null,
    productName: null,
    productPrice: null,
    workTitle: null,
    hours: [],
    imageUrl: null,
    score: 0.9,
    ...overrides,
  };
}

function directoryEntry(
  businessId: string,
  overrides: Partial<SupportDirectoryEntry> = {},
): SupportDirectoryEntry {
  return {
    businessId,
    businessName: businessId,
    businessCategory: "food",
    businessAddress: null,
    businessPhone: null,
    hours: [],
    currentLocalTime: "2026-12-05 12:00 PM",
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
    businessAddress: null,
    businessPhone: null,
    hours: [],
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
    services: [],
    serviceTotal: 0,
    ...overrides,
  };
}

function pack(entries: readonly SupportEvidenceEntry[]): SupportEvidencePack {
  return { entries };
}

describe("citedEntries", () => {
  it("keeps only the evidence whose business name appears in the reply", () => {
    const cited = entry("biz-1", { businessName: "Taqueria Casa Rosa" });
    const other = entry("biz-2", { businessName: "Pizzeria Napoli" });
    const evidence = pack([cited, other]);

    expect(citedEntries(evidence, "En Taqueria Casa Rosa hay tacos.")).toEqual([cited]);
  });

  it("returns nothing when the reply cites no evidence business", () => {
    const evidence = pack([entry("biz-1", { businessName: "Taqueria Casa Rosa" })]);

    expect(citedEntries(evidence, "El plan Comunidad es gratis.")).toEqual([]);
  });
});

describe("citedDirectoryEntries", () => {
  it("keeps only the open directory entries whose name appears in the reply", () => {
    const cited = directoryEntry("biz-1", { businessName: "Tacos El Profe" });
    const other = directoryEntry("biz-2", { businessName: "Pizzeria Napoli" });

    expect(
      citedDirectoryEntries(
        { entries: [cited, other], totalOpen: 2 },
        "Tacos El Profe está abierto ahora.",
      ),
    ).toEqual([cited]);
  });
});

describe("buildBusinessProfileLinks", () => {
  it("links a cited business and its cited product", () => {
    const links = buildBusinessProfileLinks(
      { entries: [businessProfileEntry()] },
      "Repostería La Dulce vende Pastel de chocolate a $250.00 MXN.",
    );

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "business",
        businessId: "biz-bakery",
        label: "Repostería La Dulce",
        channel: "organic",
      },
      {
        kind: "product",
        businessId: "biz-bakery",
        productId: "prod-cake",
        label: "Pastel de chocolate",
        channel: "organic",
      },
    ]);
  });

  it("does not link a product the answer did not cite", () => {
    const links = buildBusinessProfileLinks(
      { entries: [businessProfileEntry()] },
      "Repostería La Dulce está en Rioverde.",
    );

    expect(links).toEqual([
      {
        kind: "business",
        businessId: "biz-bakery",
        label: "Repostería La Dulce",
        channel: "organic",
      },
    ]);
  });
});

describe("buildSupportLinks", () => {
  it("merges and deduplicates profile links", () => {
    const links = buildSupportLinks({
      cited: [],
      highlighted: [],
      profileLinks: [
        {
          kind: "business",
          businessId: "biz-bakery",
          label: "Repostería La Dulce",
          channel: "organic",
        },
      ],
    });

    expect(links).toHaveLength(1);
    expect(links[0]?.businessId).toBe("biz-bakery");
  });

  it("links cited directory entries as business links without media ids", () => {
    const links = buildSupportLinks({
      cited: [],
      highlighted: [],
      directory: [directoryEntry("biz-1", { businessName: "Tacos El Profe" })],
    });

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "business",
        businessId: "biz-1",
        label: "Tacos El Profe",
        channel: "organic",
      },
    ]);
  });

  it("does not repeat a directory business link", () => {
    const links = buildSupportLinks({
      cited: [],
      highlighted: [],
      directory: [
        directoryEntry("biz-1", { businessName: "Tacos El Profe" }),
        directoryEntry("biz-1", { businessName: "Tacos El Profe" }),
      ],
    });

    expect(links).toHaveLength(1);
  });

  it("resolves catalog businesses to the business directory even from flyer evidence", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Plomería El Buen Caño",
          kind: "flyer",
          flyerId: "flyer-1",
        }),
      ],
      highlighted: [],
      businessTargets: new Map([["biz-1", { hasCatalog: true, flyerId: "flyer-1" }]]),
    });

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "business",
        businessId: "biz-1",
        mediaId: "med-biz-1",
        label: "Plomería El Buen Caño",
        channel: "organic",
      },
    ]);
  });

  it("resolves flyer-only businesses to their flyer", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Solo Flyer",
          kind: "work",
          flyerId: null,
        }),
      ],
      highlighted: [],
      businessTargets: new Map([["biz-1", { hasCatalog: false, flyerId: "flyer-1" }]]),
    });

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "flyer",
        businessId: "biz-1",
        flyerId: "flyer-1",
        mediaId: "med-biz-1",
        label: "Solo Flyer",
        channel: "organic",
      },
    ]);
  });

  it("prefers the cited flyer id for flyer-only businesses", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Solo Flyer",
          kind: "flyer",
          flyerId: "flyer-cited",
        }),
      ],
      highlighted: [],
      businessTargets: new Map([["biz-1", { hasCatalog: false, flyerId: "flyer-primary" }]]),
    });

    expect(links[0]).toMatchObject({ kind: "flyer", flyerId: "flyer-cited" });
  });

  it("falls back to the business link when a business has no catalog or flyer", () => {
    const links = buildSupportLinks({
      directory: [directoryEntry("biz-1", { businessName: "Sin Catálogo" })],
      cited: [],
      highlighted: [],
      businessTargets: new Map([["biz-1", { hasCatalog: false, flyerId: null }]]),
    });

    expect(links).toEqual([
      {
        kind: "business",
        businessId: "biz-1",
        label: "Sin Catálogo",
        channel: "organic",
      },
    ]);
  });

  it("deduplicates multiple evidence entries and link types per business", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Plomería El Buen Caño",
          kind: "flyer",
          flyerId: "flyer-1",
        }),
        entry("biz-1", { businessName: "Plomería El Buen Caño", kind: "work" }),
      ],
      profileLinks: [
        {
          kind: "business",
          businessId: "biz-1",
          label: "Plomería El Buen Caño",
          channel: "organic",
        },
        {
          kind: "product",
          businessId: "biz-1",
          productId: "prod-1",
          label: "Fuga",
          channel: "organic",
        },
      ],
      highlighted: [],
      businessTargets: new Map([["biz-1", { hasCatalog: true, flyerId: "flyer-1" }]]),
    });

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ kind: "business", businessId: "biz-1" });
  });

  it("resolves flyer-only directory entries and highlighted entries to flyers", () => {
    const links = buildSupportLinks({
      directory: [directoryEntry("biz-1", { businessName: "Solo Flyer" })],
      cited: [],
      highlighted: [
        entry("biz-2", { businessName: "Destacado Flyer", kind: "work", flyerId: null }),
      ],
      businessTargets: new Map([
        ["biz-1", { hasCatalog: false, flyerId: "flyer-1" }],
        ["biz-2", { hasCatalog: false, flyerId: "flyer-2" }],
      ]),
    });

    expect(links).toEqual([
      {
        kind: "flyer",
        businessId: "biz-1",
        flyerId: "flyer-1",
        label: "Solo Flyer",
        channel: "organic",
      },
      {
        kind: "flyer",
        businessId: "biz-2",
        flyerId: "flyer-2",
        mediaId: "med-biz-2",
        label: "Destacado Flyer",
        channel: "highlighted",
      },
    ]);
  });

  it("links a cited business to the business detail", () => {
    const links = buildSupportLinks({
      cited: [entry("biz-1", { businessName: "Taqueria Casa Rosa" })],
      highlighted: [],
    });

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "business",
        businessId: "biz-1",
        mediaId: "med-biz-1",
        label: "Taqueria Casa Rosa",
        channel: "organic",
      },
    ]);
  });

  it("links a cited product with its product id", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Taqueria Casa Rosa",
          kind: "product",
          productId: "prod-1",
          productName: "Tacos al pastor",
        }),
      ],
      highlighted: [],
    });

    expect(links).toEqual([
      {
        kind: "product",
        businessId: "biz-1",
        productId: "prod-1",
        mediaId: "med-biz-1",
        label: "Tacos al pastor",
        channel: "organic",
      },
    ]);
  });

  it("links a cited flyer with its flyer id", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", {
          businessName: "Taqueria Casa Rosa",
          kind: "flyer",
          flyerId: "flyer-1",
        }),
      ],
      highlighted: [],
    });

    expect(links).toEqual([
      {
        kind: "flyer",
        businessId: "biz-1",
        flyerId: "flyer-1",
        mediaId: "med-biz-1",
        label: "Taqueria Casa Rosa",
        channel: "organic",
      },
    ]);
  });

  it("links highlighted alternatives with the highlighted channel", () => {
    const links = buildSupportLinks({
      cited: [entry("biz-1", { businessName: "Taqueria Casa Rosa" })],
      highlighted: [entry("biz-2", { businessName: "Pizzeria Napoli" })],
    });

    expect(links.map((link) => [link.businessId, link.channel])).toEqual([
      ["biz-1", "organic"],
      ["biz-2", "highlighted"],
    ]);
  });

  it("does not link a candidate outside the cited or highlighted evidence", () => {
    const links = buildSupportLinks({
      cited: [entry("biz-1", { businessName: "Taqueria Casa Rosa" })],
      highlighted: [],
    });

    expect(links.map((link) => link.businessId)).toEqual(["biz-1"]);
  });

  it("keeps one link per target when the same business repeats", () => {
    const links = buildSupportLinks({
      cited: [
        entry("biz-1", { businessName: "Taqueria Casa Rosa" }),
        entry("biz-1", { businessName: "Taqueria Casa Rosa", mediaId: "med-2" }),
      ],
      highlighted: [entry("biz-1", { businessName: "Taqueria Casa Rosa" })],
    });

    expect(links).toHaveLength(1);
    expect(links[0]?.channel).toBe("organic");
  });

  it("links every product search business", () => {
    const productLinks = buildProductBusinessLinks({
      entries: [
        {
          businessId: "biz-tacos",
          businessName: "Tacos El Profe",
          businessCategory: "food",
          businessAddress: null,
          businessPhone: null,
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
      totalBusinesses: 1,
    });

    const links = buildSupportLinks({ cited: [], highlighted: [], productLinks });

    expect(links).toEqual<SupportLink[]>([
      {
        kind: "business",
        businessId: "biz-tacos",
        label: "Tacos El Profe",
        channel: "organic",
      },
    ]);
  });
});
