import { hourLines } from "@aqui-suena/ui/business-detail/utils/format";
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

    expect(lines).toEqual(["Lun - Sáb 9:00 – 17:00"]);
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

    expect(lines).toEqual(["Lun - Vie 20:00 – 22:00", "Sáb - Dom 8:00 – 10:00"]);
  });

  it("keeps a single day as one line", () => {
    expect(hourLines([hour(3, 600, 720)], es.weekdays)).toEqual(["Mié 10:00 – 12:00"]);
  });

  it("does not merge non-consecutive days with the same schedule", () => {
    const lines = hourLines([hour(1, 600, 720), hour(3, 600, 720)], es.weekdays);

    expect(lines).toEqual(["Lun 10:00 – 12:00", "Mié 10:00 – 12:00"]);
  });

  it("sorts Monday first even when Sunday is present", () => {
    const lines = hourLines([hour(0, 480, 600), hour(1, 600, 720), hour(2, 600, 720)], es.weekdays);

    expect(lines).toEqual(["Lun - Mar 10:00 – 12:00", "Dom 8:00 – 10:00"]);
  });
});
