import { formatTime12h } from "@aqui-suena/api/client";
import { formatSchedule } from "@aqui-suena/ui/ads-carousel/utils/format-schedule";
import { es } from "@aqui-suena/ui/i18n/locales";
import { describe, expect, it } from "vitest";

describe("formatTime12h", () => {
  it("formats minutes as 12-hour display time", () => {
    expect(formatTime12h(480)).toBe("8:00 AM");
    expect(formatTime12h(570)).toBe("9:30 AM");
    expect(formatTime12h(18 * 60 + 30)).toBe("6:30 PM");
    expect(formatTime12h(12 * 60)).toBe("12:00 PM");
    expect(formatTime12h(0)).toBe("12:00 AM");
  });
});

describe("formatSchedule", () => {
  it("groups consecutive days with the same range", () => {
    const hours = [1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      openMinute: 9 * 60,
      closeMinute: 17 * 60,
    }));

    expect(formatSchedule(hours, es.weekdays)).toBe("Lun–Sáb 9:00 AM – 5:00 PM");
  });

  it("renders every range of a split shift on the same group", () => {
    const hours = [
      { day: 1, openMinute: 9 * 60, closeMinute: 13 * 60 },
      { day: 1, openMinute: 16 * 60, closeMinute: 20 * 60 },
    ];

    expect(formatSchedule(hours, es.weekdays)).toBe("Lun 9:00 AM – 1:00 PM, 4:00 PM – 8:00 PM");
  });

  it("keeps non-consecutive days in separate groups", () => {
    const hours = [
      { day: 1, openMinute: 8 * 60, closeMinute: 12 * 60 },
      { day: 3, openMinute: 8 * 60, closeMinute: 12 * 60 },
    ];

    expect(formatSchedule(hours, es.weekdays)).toBe(
      "Lun 8:00 AM – 12:00 PM · Mié 8:00 AM – 12:00 PM",
    );
  });

  it("returns an empty string without hours", () => {
    expect(formatSchedule([], es.weekdays)).toBe("");
  });
});
