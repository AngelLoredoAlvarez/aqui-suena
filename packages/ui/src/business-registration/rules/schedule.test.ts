import {
  autoFormatBusinessTimeInput,
  businessTimePeriod,
  completeBusinessTimeInput,
  formatBusinessDateValue,
  formatBusinessTimeValue,
  isValidBusinessDate,
  isValidBusinessTimeRange,
  maskBusinessDateInput,
  nextBusinessTimeRange,
  parseBusinessDateInput,
  parseBusinessTimeFieldInput,
  parseBusinessTimeInput,
  parseBusinessTimeMinutes,
  sanitizeBusinessDateInput,
  sanitizeBusinessTimeFieldInput,
  sanitizeBusinessTimeInput,
} from "@aqui-suena/ui/business-registration/rules/schedule";
import { describe, expect, it } from "vitest";

describe("business schedule helpers", () => {
  it("parses HH:MM times into minutes", () => {
    expect(parseBusinessTimeMinutes("00:00")).toBe(0);
    expect(parseBusinessTimeMinutes("09:30")).toBe(570);
    expect(parseBusinessTimeMinutes("23:59")).toBe(1439);
    expect(parseBusinessTimeMinutes("24:00")).toBeNull();
    expect(parseBusinessTimeMinutes("9:00")).toBeNull();
    expect(parseBusinessTimeMinutes("09:60")).toBeNull();
  });

  it("validates ranges with distinct valid times", () => {
    expect(isValidBusinessTimeRange("09:00", "18:00")).toBe(true);
    expect(isValidBusinessTimeRange("18:00", "02:00")).toBe(true);
    expect(isValidBusinessTimeRange("09:00", "09:00")).toBe(false);
    expect(isValidBusinessTimeRange("09:00", "25:00")).toBe(false);
    expect(isValidBusinessTimeRange("", "18:00")).toBe(false);
  });

  it("sanitizes time and date inputs", () => {
    expect(sanitizeBusinessTimeInput("09:00abc")).toBe("09:00");
    expect(sanitizeBusinessTimeInput("1a2b3c4d5e")).toBe("12345");
    expect(sanitizeBusinessDateInput("2026-12-25xx")).toBe("2026-12-25");
    expect(sanitizeBusinessDateInput("20261225")).toBe("20261225");
  });

  it("validates real calendar dates in YYYY-MM-DD format", () => {
    expect(isValidBusinessDate("2026-12-25")).toBe(true);
    expect(isValidBusinessDate("2028-02-29")).toBe(true);
    expect(isValidBusinessDate("2026-02-29")).toBe(false);
    expect(isValidBusinessDate("2026-13-01")).toBe(false);
    expect(isValidBusinessDate("25/12/2026")).toBe(false);
  });

  it("builds the next range from the previous range duration", () => {
    expect(nextBusinessTimeRange({ open: "09:00", close: "10:00" })).toEqual({
      open: "10:00",
      close: "11:00",
    });
    expect(nextBusinessTimeRange({ open: "22:00", close: "02:00" })).toEqual({
      open: "02:00",
      close: "06:00",
    });
    expect(nextBusinessTimeRange({ open: "09:00", close: "09:00" })).toEqual({
      open: "09:00",
      close: "",
    });
    expect(nextBusinessTimeRange({ open: "", close: "" })).toEqual({
      open: "",
      close: "",
    });
  });

  it("formats and parses 12-hour times", () => {
    expect(formatBusinessTimeValue("09:00")).toBe("9:00 AM");
    expect(formatBusinessTimeValue("18:30")).toBe("6:30 PM");
    expect(formatBusinessTimeValue("00:00")).toBe("12:00 AM");
    expect(formatBusinessTimeValue("12:00")).toBe("12:00 PM");
    expect(formatBusinessTimeValue("")).toBe("");

    expect(parseBusinessTimeInput("9:00 AM")).toBe("09:00");
    expect(parseBusinessTimeInput("6:30 PM")).toBe("18:30");
    expect(parseBusinessTimeInput("12:00 AM")).toBe("00:00");
    expect(parseBusinessTimeInput("12:00 PM")).toBe("12:00");
    expect(parseBusinessTimeInput("13:00 PM")).toBeNull();
    expect(parseBusinessTimeInput("09:00")).toBeNull();
    expect(parseBusinessTimeInput("25:00")).toBeNull();

    expect(sanitizeBusinessTimeFieldInput("9:00 am!")).toBe("9:00 am");
    expect(sanitizeBusinessTimeFieldInput("09:00!xyz")).toBe("09:00");
  });

  it("auto-completes partial and compact time input", () => {
    expect(businessTimePeriod("09:00")).toBe("AM");
    expect(businessTimePeriod("18:00")).toBe("PM");
    expect(businessTimePeriod("invalid")).toBeNull();

    expect(parseBusinessTimeFieldInput("9", "AM")).toBe("09:00");
    expect(parseBusinessTimeFieldInput("930", "PM")).toBe("21:30");
    expect(parseBusinessTimeFieldInput("1830", "AM")).toBe("18:30");
    expect(parseBusinessTimeFieldInput("9:3", "AM")).toBe("09:30");
    expect(parseBusinessTimeFieldInput("12", "PM")).toBe("12:00");
    expect(parseBusinessTimeFieldInput("25:00", "AM")).toBeNull();

    expect(autoFormatBusinessTimeInput("1830", "AM")).toEqual({
      canonical: "18:30",
      display: "6:30 PM",
    });
    expect(autoFormatBusinessTimeInput("930p", "AM")).toEqual({
      canonical: "21:30",
      display: "9:30 PM",
    });
    expect(autoFormatBusinessTimeInput("9:30", "PM")).toEqual({
      canonical: "21:30",
      display: "9:30 PM",
    });
    expect(autoFormatBusinessTimeInput("9", "AM")).toBeNull();
    expect(autoFormatBusinessTimeInput("930", "AM")).toBeNull();

    expect(completeBusinessTimeInput("9", "AM")).toEqual({
      canonical: "09:00",
      display: "9:00 AM",
    });
    expect(completeBusinessTimeInput("930", "PM")).toEqual({
      canonical: "21:30",
      display: "9:30 PM",
    });
    expect(completeBusinessTimeInput("9:3", "AM")).toEqual({
      canonical: "09:30",
      display: "9:30 AM",
    });
    expect(completeBusinessTimeInput("50", "AM")).toBeNull();
    expect(completeBusinessTimeInput("", "AM")).toBeNull();
  });

  it("formats, masks and parses dates according to the locale", () => {
    expect(formatBusinessDateValue("2026-12-25", "es")).toBe("25/12/2026");
    expect(formatBusinessDateValue("2026-12-25", "en")).toBe("12/25/2026");
    expect(formatBusinessDateValue("", "es")).toBe("");

    expect(maskBusinessDateInput("25122026")).toBe("25/12/2026");
    expect(maskBusinessDateInput("2512")).toBe("25/12");
    expect(maskBusinessDateInput("12/25/2026")).toBe("12/25/2026");

    expect(parseBusinessDateInput("25/12/2026", "es")).toBe("2026-12-25");
    expect(parseBusinessDateInput("12/25/2026", "en")).toBe("2026-12-25");
    expect(parseBusinessDateInput("30/02/2026", "es")).toBeNull();
    expect(parseBusinessDateInput("25/12/2026", "en")).toBeNull();
  });
});
