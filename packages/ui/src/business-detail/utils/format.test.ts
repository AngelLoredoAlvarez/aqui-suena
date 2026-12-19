import { hourLines, servicePhoto } from "@aqui-suena/ui/business-detail/utils/format";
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
