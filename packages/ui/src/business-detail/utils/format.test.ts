import {
  businessCover,
  businessInitials,
  businessLogo,
  hourLines,
  productPhoto,
  productPhotos,
  servicePhoto,
  servicePhotos,
} from "@aqui-suena/ui/business-detail/utils/format";
import { es } from "@aqui-suena/ui/i18n/locales";
import { describe, expect, it } from "vitest";

function hour(day: number, openMinute: number, closeMinute: number) {
  return { id: `h-${day}`, businessId: "biz-1", day, openMinute, closeMinute };
}

describe("hourLines", () => {
  it("groups consecutive weekdays with the same schedule", () => {
    const lines = hourLines(
      [1, 2, 3, 4, 5, 6].map((day) => hour(day, 540, 1020)),
      es.weekdays,
    );

    expect(lines).toEqual(["Lun - Sáb 9:00 AM – 5:00 PM"]);
  });

  it("separates weekdays from a different weekend schedule", () => {
    const lines = hourLines(
      [
        ...[1, 2, 3, 4, 5].map((day) => hour(day, 1200, 1020 + 5 * 60)),
        hour(6, 480, 600),
        hour(0, 480, 600),
      ],
      es.weekdays,
    );

    expect(lines).toEqual(["Lun - Vie 8:00 PM – 10:00 PM", "Sáb - Dom 8:00 AM – 10:00 AM"]);
  });

  it("keeps a single day as one line", () => {
    expect(hourLines([hour(3, 600, 720)], es.weekdays)).toEqual(["Mié 10:00 AM – 12:00 PM"]);
  });

  it("does not merge non-consecutive days with the same schedule", () => {
    const lines = hourLines([hour(1, 600, 720), hour(3, 600, 720)], es.weekdays);

    expect(lines).toEqual(["Lun 10:00 AM – 12:00 PM", "Mié 10:00 AM – 12:00 PM"]);
  });

  it("renders every range of a split shift on the same line", () => {
    const lines = hourLines([hour(1, 9 * 60, 13 * 60), hour(1, 16 * 60, 20 * 60)], es.weekdays);

    expect(lines).toEqual(["Lun 9:00 AM – 1:00 PM, 4:00 PM – 8:00 PM"]);
  });

  it("sorts Monday first even when Sunday is present", () => {
    const lines = hourLines([hour(0, 480, 600), hour(1, 600, 720), hour(2, 600, 720)], es.weekdays);

    expect(lines).toEqual(["Lun - Mar 10:00 AM – 12:00 PM", "Dom 8:00 AM – 10:00 AM"]);
  });
});

describe("businessLogo", () => {
  const photo = (
    id: string,
    kind: "work" | "product" | "logo" | "cover",
    url: string | null = `https://img.example.com/${id}.png`,
  ) => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId: null,
    productId: null,
    url,
  });

  it("picks only a logo photo with a valid URL", () => {
    const photos = [
      photo("work", "work"),
      photo("missing-logo", "logo", " "),
      photo("logo", "logo"),
      photo("product", "product"),
    ];

    expect(businessLogo(photos)?.id).toBe("logo");
  });

  it("returns null without a logo instead of falling back to other photos", () => {
    expect(businessLogo([photo("work", "work"), photo("product", "product")])).toBeNull();
  });
});

describe("businessCover", () => {
  const photo = (
    id: string,
    kind: "work" | "product" | "logo" | "cover",
    url: string | null = `https://img.example.com/${id}.png`,
  ) => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId: null,
    productId: null,
    url,
  });

  it("picks only a cover photo with a valid URL", () => {
    const photos = [
      photo("logo", "logo"),
      photo("missing-cover", "cover", " "),
      photo("cover", "cover"),
      photo("product", "product"),
    ];

    expect(businessCover(photos)?.id).toBe("cover");
  });

  it("returns null without a cover instead of falling back to other photos", () => {
    expect(businessCover([photo("logo", "logo"), photo("product", "product")])).toBeNull();
  });
});

describe("productPhoto", () => {
  const photo = (
    id: string,
    kind: "work" | "product" | "logo" | "cover",
    productId: string | null = null,
    url: string | null = `https://img.example.com/${id}.png`,
  ) => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId: null,
    productId,
    url,
  });

  it("falls back to the logo before other photos", () => {
    const photos = [photo("cover", "cover"), photo("logo", "logo"), photo("product", "product")];

    expect(productPhoto(photos, "other-product")?.id).toBe("logo");
  });

  it("never falls back to the business cover", () => {
    expect(productPhoto([photo("cover", "cover")], "other-product")).toBeNull();
  });
});

describe("businessInitials", () => {
  it("uses up to two significant words and skips particles", () => {
    expect(businessInitials("El Sazón de Ale")).toBe("SA");
    expect(businessInitials("Comida Casera Riquísima")).toBe("CC");
    expect(businessInitials('Tacos "El Profe"')).toBe("TP");
    expect(businessInitials("Hojarasca")).toBe("H");
  });
});

describe("productPhotos", () => {
  const photo = (
    id: string,
    kind: "work" | "product" | "logo",
    productId: string | null,
    url: string | null = `https://img.example.com/${id}.png`,
  ) => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId: null,
    productId,
    url,
  });

  it("keeps the product's own photos up to the allowed limit", () => {
    const photos = [
      photo("other", "product", "prod-2"),
      photo("logo", "logo", null),
      photo("p1", "product", "prod-1"),
      photo("p2", "product", "prod-1"),
      photo("missing", "product", "prod-1", null),
      photo("p3", "product", "prod-1"),
      photo("p4", "product", "prod-1"),
    ];

    expect(productPhotos(photos, "prod-1").map((item) => item.id)).toEqual(["p1", "p2", "p3"]);
  });

  it("returns no product photos when the product has none", () => {
    expect(
      productPhotos([photo("logo", "logo", null), photo("other", "product", "prod-2")], "prod-1"),
    ).toEqual([]);
  });
});

describe("servicePhoto", () => {
  const workEntries = [
    { id: "work-fugas", businessId: "biz-1", title: "  Reparación de fugas ", description: null },
    { id: "work-drenaje", businessId: "biz-1", title: "Destape de drenaje", description: null },
  ];

  const photo = (id: string, workEntryId: string | null, kind: "work" | "product" | "logo") => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId,
    productId: null,
    url: `https://img.example.com/${id}.png`,
  });

  it("picks the photo attached to the work entry matching the service name", () => {
    const photos = [
      photo("product", null, "product"),
      photo("drenaje", "work-drenaje", "work"),
      photo("fugas", "work-fugas", "work"),
    ];

    expect(servicePhoto(photos, workEntries, { name: "reparación de fugas" })?.id).toBe("fugas");
  });

  it("falls back to the first work photo when no work entry matches", () => {
    const photos = [
      photo("product", null, "product"),
      photo("drenaje", "work-drenaje", "work"),
      photo("fugas", "work-fugas", "work"),
    ];

    expect(servicePhoto(photos, workEntries, { name: "Instalación de calentador" })?.id).toBe(
      "drenaje",
    );
  });

  it("returns null when there are no work photos with a URL", () => {
    expect(
      servicePhoto([photo("product", null, "product")], workEntries, { name: "x" }),
    ).toBeNull();
  });
});

describe("servicePhotos", () => {
  const workEntries = [
    { id: "work-fugas", businessId: "biz-1", title: "  Reparación de fugas ", description: null },
    { id: "work-drenaje", businessId: "biz-1", title: "Destape de drenaje", description: null },
  ];

  const photo = (
    id: string,
    workEntryId: string | null,
    kind: "work" | "product" | "logo",
    url: string | null = `https://img.example.com/${id}.png`,
  ) => ({
    id,
    businessId: "biz-1",
    kind,
    workEntryId,
    productId: null,
    url,
  });

  it("keeps the matching work entry's photos up to the allowed limit", () => {
    const photos = [
      photo("product", null, "product"),
      photo("drenaje", "work-drenaje", "work"),
      photo("fugas-1", "work-fugas", "work"),
      photo("fugas-missing", "work-fugas", "work", null),
      photo("fugas-2", "work-fugas", "work"),
      photo("fugas-3", "work-fugas", "work"),
      photo("fugas-4", "work-fugas", "work"),
    ];

    expect(
      servicePhotos(photos, workEntries, { name: "reparación de fugas" }).map((p) => p.id),
    ).toEqual(["fugas-1", "fugas-2", "fugas-3"]);
  });

  it("falls back to the first work photo when no matching entry has photos", () => {
    const photos = [
      photo("product", null, "product"),
      photo("drenaje", "work-drenaje", "work"),
      photo("fugas", "work-fugas", "work"),
    ];

    expect(
      servicePhotos(photos, workEntries, { name: "Instalación de calentador" }).map((p) => p.id),
    ).toEqual(["drenaje"]);
  });

  it("returns no service photos without valid work imagery", () => {
    expect(servicePhotos([photo("product", null, "product")], workEntries, { name: "x" })).toEqual(
      [],
    );
  });
});
