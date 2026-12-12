import { formatTime12h, formatTime24h } from "@aqui-suena/api/domain/directory/contracts/listing";
import { describe, expect, it } from "vitest";

describe("formatTime24h", () => {
  it("formats 24-hour time for internal comparisons", () => {
    expect(formatTime24h(8 * 60)).toBe("8:00");
    expect(formatTime24h(18 * 60 + 30)).toBe("18:30");
    expect(formatTime24h(0)).toBe("0:00");
    expect(formatTime24h(1440 + 8 * 60)).toBe("8:00");
  });
});

describe("formatTime12h", () => {
  it("formats 12-hour display time with AM and PM", () => {
    expect(formatTime12h(8 * 60)).toBe("8:00 AM");
    expect(formatTime12h(12 * 60)).toBe("12:00 PM");
    expect(formatTime12h(18 * 60 + 30)).toBe("6:30 PM");
    expect(formatTime12h(0)).toBe("12:00 AM");
    expect(formatTime12h(1440 + 8 * 60)).toBe("8:00 AM");
  });
});
