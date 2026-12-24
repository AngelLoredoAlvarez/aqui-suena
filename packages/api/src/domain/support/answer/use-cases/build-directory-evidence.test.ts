import type { Business } from "@aqui-suena/api/domain/directory/model/business";
import type {
  BusinessDirectoryEntry,
  BusinessDirectoryReader,
} from "@aqui-suena/api/domain/directory/model/business-directory";
import type { Hour } from "@aqui-suena/api/domain/directory/model/hour";
import { BuildDirectoryEvidence } from "@aqui-suena/api/domain/support/answer/use-cases/build-directory-evidence";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-05T18:00:00Z");

function business(
  id: string,
  name: string,
  category: Business["category"],
  timezone = "America/Mexico_City",
): Business {
  return {
    id,
    accountId: `acc-${id}`,
    name,
    category,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "+525512345678",
    email: null,
    address: "Calle Reforma 10",
    timezone,
    delivery: true,
    hiddenAt: null,
    retainedUntil: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
}

function hour(id: string, businessId: string, day: number, open: number, close: number): Hour {
  return { id, businessId, day, openMinute: open, closeMinute: close };
}

function entry(businessValue: Business, hours: Hour[] = []): BusinessDirectoryEntry {
  return { business: businessValue, hours };
}

class FakeReader implements BusinessDirectoryReader {
  calls = 0;

  constructor(private readonly entries: BusinessDirectoryEntry[]) {}

  async listVisible(): Promise<BusinessDirectoryEntry[]> {
    this.calls += 1;

    return this.entries;
  }
}

function fixture(entries: BusinessDirectoryEntry[]) {
  const reader = new FakeReader(entries);

  let clockCalls = 0;

  const builder = new BuildDirectoryEvidence({
    directory: reader,
    now: () => {
      clockCalls += 1;

      return NOW;
    },
  });

  return { builder, reader, clockCalls: () => clockCalls };
}

describe("BuildDirectoryEvidence", () => {
  it("keeps only open businesses ordered by category and name", async () => {
    const entries = [
      entry(business("biz-trades", "Plomeria Ruiz", "trades"), [
        hour("h1", "biz-trades", 6, 10 * 60, 14 * 60),
      ]),
      entry(business("biz-food-2", "Tacos El Profe", "food"), [
        hour("h2", "biz-food-2", 6, 9 * 60, 15 * 60),
      ]),
      entry(business("biz-health", "Veterinaria Norte", "health"), [
        hour("h3", "biz-health", 6, 8 * 60, 20 * 60),
      ]),
      entry(business("biz-food-1", "Pizzeria Napoli", "food"), [
        hour("h4", "biz-food-1", 6, 11 * 60, 23 * 60),
      ]),
      entry(business("biz-hardware", "Ferreteria Lopez", "hardware"), [
        hour("h5", "biz-hardware", 1, 9 * 60, 18 * 60),
      ]),
      entry(business("biz-empty", "Sin Horario", "other")),
      entry(business("biz-bad-zone", "Zona Remota", "other", "Not/AZone"), [
        hour("h6", "biz-bad-zone", 6, 0, 60),
      ]),
    ];

    const { builder, reader, clockCalls } = fixture(entries);

    const evidence = await builder.build();

    expect(reader.calls).toBe(1);
    expect(clockCalls()).toBe(1);
    expect(evidence.totalOpen).toBe(4);
    expect(evidence.entries.map((item) => item.businessName)).toEqual([
      "Pizzeria Napoli",
      "Tacos El Profe",
      "Veterinaria Norte",
      "Plomeria Ruiz",
    ]);
    expect(evidence.entries[0]).toEqual({
      businessId: "biz-food-1",
      businessName: "Pizzeria Napoli",
      businessCategory: "food",
      businessAddress: "Calle Reforma 10",
      businessPhone: "+525512345678",
      hours: [hour("h4", "biz-food-1", 6, 11 * 60, 23 * 60)],
      currentLocalTime: "2026-12-05 12:00 PM",
      timezone: "America/Mexico_City",
      openNow: true,
      closesAt: "11:00 PM",
    });
  });

  it("keeps the requested business order before the evidence limit", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      entry(business(`biz-${index}`, `Negocio ${String(index).padStart(2, "0")}`, "food"), [
        hour(`h-${index}`, `biz-${index}`, 6, 9 * 60, 15 * 60),
      ]),
    );

    const { builder } = fixture(entries);
    const businessOrder = Array.from({ length: 12 }, (_, index) => `biz-${11 - index}`);

    const evidence = await builder.build({ businessOrder });

    expect(evidence.entries).toHaveLength(10);
    expect(evidence.entries[0]?.businessId).toBe("biz-11");
    expect(evidence.entries[9]?.businessId).toBe("biz-2");
    expect(evidence.totalOpen).toBe(12);
  });

  it("lists every visible business in listing mode, including closed ones", async () => {
    const entries = [
      entry(business("biz-open", "Tacos El Profe", "food"), [
        hour("h1", "biz-open", 6, 9 * 60, 15 * 60),
      ]),
      entry(business("biz-closed", "Ferreteria Lopez", "hardware"), [
        hour("h2", "biz-closed", 1, 9 * 60, 18 * 60),
      ]),
      entry(business("biz-empty", "Sin Horario", "other")),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({ listing: true });

    expect(evidence.listing).toBe(true);
    expect(evidence.requestedDay).toBeUndefined();
    expect(evidence.totalOpen).toBe(3);
    expect(evidence.entries.map((item) => item.businessName)).toEqual(
      expect.arrayContaining(["Tacos El Profe", "Ferreteria Lopez", "Sin Horario"]),
    );
    expect(evidence.entries.find((item) => item.businessName === "Ferreteria Lopez")).toMatchObject(
      {
        openNow: false,
      },
    );
  });

  it("caps listing entries and filters them by business ids", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      entry(business(`biz-${index}`, `Negocio ${String(index).padStart(2, "0")}`, "food"), [
        hour(`hour-${index}`, `biz-${index}`, 6, 0, 24 * 60 - 1),
      ]),
    );

    const { builder } = fixture(entries);

    const capped = await builder.build({ listing: true });

    expect(capped.totalOpen).toBe(12);
    expect(capped.entries).toHaveLength(10);

    const filtered = await builder.build({
      listing: true,
      businessIds: new Set(["biz-3", "biz-7"]),
    });

    expect(filtered.totalOpen).toBe(2);
    expect(filtered.entries.map((item) => item.businessName)).toEqual(["Negocio 03", "Negocio 07"]);
  });

  it("returns an empty pack when no visible business is open", async () => {
    const { builder } = fixture([
      entry(business("biz-closed", "Ferreteria Lopez", "hardware"), [
        hour("h1", "biz-closed", 1, 9 * 60, 18 * 60),
      ]),
      entry(business("biz-empty", "Sin Horario", "other")),
    ]);

    await expect(builder.build()).resolves.toEqual({ entries: [], totalOpen: 0 });
  });

  it("lists businesses with hours on the requested day", async () => {
    const entries = [
      entry(business("biz-sunday", "Tacos El Profe", "food"), [
        hour("h1", "biz-sunday", 0, 9 * 60, 15 * 60),
      ]),
      entry(business("biz-monday", "Ferreteria Lopez", "hardware"), [
        hour("h2", "biz-monday", 1, 9 * 60, 18 * 60),
      ]),
      entry(business("biz-sunday-2", "Reposteria La Dulce", "food"), [
        hour("h3", "biz-sunday-2", 0, 10 * 60, 14 * 60),
        hour("h4", "biz-sunday-2", 1, 10 * 60, 14 * 60),
      ]),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({ day: 0 });

    expect(evidence.requestedDay).toBe(0);
    expect(evidence.totalOpen).toBe(2);
    expect(evidence.entries.map((item) => item.businessName)).toEqual([
      "Reposteria La Dulce",
      "Tacos El Profe",
    ]);
    expect(evidence.entries[0]?.hours).toEqual([hour("h3", "biz-sunday-2", 0, 10 * 60, 14 * 60)]);
    expect(evidence.entries[0]?.openNow).toBe(false);
    expect(evidence.entries[0]?.currentLocalTime).toBeNull();
    expect(evidence.entries[0]?.closesAt).toBeNull();
  });

  it("filters the requested day by business ids", async () => {
    const entries = [
      entry(business("biz-sunday", "Tacos El Profe", "food"), [
        hour("h1", "biz-sunday", 0, 9 * 60, 15 * 60),
      ]),
      entry(business("biz-sunday-2", "Reposteria La Dulce", "food"), [
        hour("h2", "biz-sunday-2", 0, 10 * 60, 14 * 60),
      ]),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({ day: 0, businessIds: new Set(["biz-sunday"]) });

    expect(evidence.entries.map((item) => item.businessName)).toEqual(["Tacos El Profe"]);
    expect(evidence.totalOpen).toBe(1);
  });

  it("keeps requested-day entries whose hours reach past the after time", async () => {
    const entries = [
      entry(business("biz-early", "Tacos Temprano", "food"), [
        hour("h1", "biz-early", 1, 8 * 60, 9 * 60 + 30),
      ]),
      entry(business("biz-day", "Tacos Todo El Dia", "food"), [
        hour("h2", "biz-day", 1, 9 * 60, 15 * 60),
      ]),
      entry(business("biz-late", "Tacos Nocturnos", "food"), [
        hour("h3", "biz-late", 1, 11 * 60, 18 * 60),
      ]),
      entry(business("biz-other-day", "Tacos Lunes", "food"), [
        hour("h4", "biz-other-day", 2, 9 * 60, 15 * 60),
      ]),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({ day: 1, afterMinute: 10 * 60 });

    expect(evidence.requestedDay).toBe(1);
    expect(evidence.afterMinute).toBe(600);
    expect(evidence.totalOpen).toBe(2);
    expect(evidence.entries.map((item) => item.businessName).sort()).toEqual(
      ["Tacos Nocturnos", "Tacos Todo El Dia"].sort(),
    );
  });

  it("returns an empty requested-day pack when no business has hours that day", async () => {
    const { builder } = fixture([
      entry(business("biz-monday", "Ferreteria Lopez", "hardware"), [
        hour("h1", "biz-monday", 1, 9 * 60, 18 * 60),
      ]),
    ]);

    await expect(builder.build({ day: 0 })).resolves.toEqual({
      entries: [],
      totalOpen: 0,
      requestedDay: 0,
    });
  });

  it("keeps the day entries and marks a product-filter miss", async () => {
    const { builder } = fixture([
      entry(business("biz-sunday", "Pollos Camperos", "food"), [
        hour("h1", "biz-sunday", 0, 9 * 60, 15 * 60),
      ]),
    ]);

    const evidence = await builder.build({ day: 0, productFilterMiss: true });

    expect(evidence.entries.map((item) => item.businessName)).toEqual(["Pollos Camperos"]);
    expect(evidence.productFilterMiss).toBe(true);
  });

  it("filters by city or municipality and echoes the matched location label", async () => {
    const entries = [
      entry(
        {
          ...business("biz-rio", "Tacos Rio", "food"),
          address: "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí",
        },
        [hour("h1", "biz-rio", 6, 9 * 60, 15 * 60)],
      ),
      entry(
        {
          ...business("biz-fernandez", "Tacos Fernandez", "food"),
          address: "Calle Juárez #10, Centro, Ciudad Fernández, San Luis Potosí",
        },
        [hour("h2", "biz-fernandez", 6, 9 * 60, 15 * 60)],
      ),
    ];

    const { builder } = fixture(entries);

    const rioverde = await builder.build({ location: "rioverde" });

    expect(rioverde.location).toBe("rioverde");
    expect(rioverde.locationLabel).toBe("Rioverde");
    expect(rioverde.entries.map((item) => item.businessName)).toEqual(["Tacos Rio"]);

    const fernandez = await builder.build({ location: "cd fernandez" });

    expect(fernandez.location).toBe("cd fernandez");
    expect(fernandez.locationLabel).toBe("Ciudad Fernández");
    expect(fernandez.entries.map((item) => item.businessName)).toEqual(["Tacos Fernandez"]);
  });

  it("filters a listing by directory classification and location", async () => {
    const classification = {
      category: "trades" as const,
      subcategory: "plumber" as const,
      labelEs: "plomeros",
      labelEn: "plumbers",
    };

    const entries = [
      entry(
        {
          ...business("biz-plumber", "Plomería El Buen Caño", "trades"),
          subcategory: "plumber",
          address: "Calle Aldama #87, Zona Centro, Rioverde, San Luis Potosí",
        },
        [hour("h1", "biz-plumber", 1, 9 * 60, 18 * 60)],
      ),
      entry(
        {
          ...business("biz-electrician", "Electricidad Rangel", "trades"),
          subcategory: "electrician",
          address: "Calle Galeana #132, Zona Centro, Rioverde, San Luis Potosí",
        },
        [hour("h2", "biz-electrician", 1, 9 * 60, 18 * 60)],
      ),
      entry(
        {
          ...business("biz-plumber-other", "Plomería Fernández", "trades"),
          subcategory: "plumber",
          address: "Calle Juárez #10, Centro, Ciudad Fernández, San Luis Potosí",
        },
        [hour("h3", "biz-plumber-other", 1, 9 * 60, 18 * 60)],
      ),
      entry(business("biz-food", "Tacos El Profe", "food"), [
        hour("h4", "biz-food", 1, 9 * 60, 18 * 60),
      ]),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({
      listing: true,
      location: "rioverde",
      classification,
    });

    expect(evidence.listing).toBe(true);
    expect(evidence.classification).toEqual(classification);
    expect(evidence.location).toBe("rioverde");
    expect(evidence.locationLabel).toBe("Rioverde");
    expect(evidence.entries.map((item) => item.businessName)).toEqual(["Plomería El Buen Caño"]);
  });

  it("keeps only delivery businesses and echoes the delivery filter", async () => {
    const entries = [
      entry(business("biz-delivery", "Tacos El Profe", "food"), [
        hour("h1", "biz-delivery", 6, 9 * 60, 15 * 60),
      ]),
      entry({ ...business("biz-pickup", "Tacos Sin Envio", "food"), delivery: false }, [
        hour("h2", "biz-pickup", 6, 9 * 60, 15 * 60),
      ]),
    ];

    const { builder } = fixture(entries);

    const evidence = await builder.build({ delivery: true });

    expect(evidence.delivery).toBe(true);
    expect(evidence.totalOpen).toBe(1);
    expect(evidence.entries.map((item) => item.businessName)).toEqual(["Tacos El Profe"]);
  });

  it("caps the listed open businesses and reports the total open count", async () => {
    const entries = Array.from({ length: 12 }, (_, index) =>
      entry(business(`biz-${index}`, `Negocio ${String(index).padStart(2, "0")}`, "food"), [
        hour(`hour-${index}`, `biz-${index}`, 6, 0, 24 * 60 - 1),
      ]),
    );

    const { builder } = fixture(entries);

    const evidence = await builder.build();

    expect(evidence.totalOpen).toBe(12);
    expect(evidence.entries).toHaveLength(10);
    expect(evidence.entries.at(-1)?.businessName).toBe("Negocio 09");
  });
});
