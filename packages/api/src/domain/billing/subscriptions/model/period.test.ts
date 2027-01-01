import { addInterval, addMonths } from "@aqui-suena/api/domain/billing/subscriptions/model/period";
import { describe, expect, it } from "vitest";

function iso(date: Date): string {
  return date.toISOString();
}

describe("addMonths", () => {
  it("clamps January 31 to the last day of February", () => {
    expect(iso(addMonths(new Date("2026-01-31T00:00:00Z"), 1))).toBe("2026-02-28T00:00:00.000Z");
  });

  it("clamps January 31 to February 29 in a leap year", () => {
    expect(iso(addMonths(new Date("2024-01-31T00:00:00Z"), 1))).toBe("2024-02-29T00:00:00.000Z");
  });

  it("clamps March 31 to April 30", () => {
    expect(iso(addMonths(new Date("2026-03-31T00:00:00Z"), 1))).toBe("2026-04-30T00:00:00.000Z");
  });

  it("rolls December 31 into the next January", () => {
    expect(iso(addMonths(new Date("2026-12-31T00:00:00Z"), 1))).toBe("2027-01-31T00:00:00.000Z");
  });

  it("preserves the day when it exists in the target month", () => {
    expect(iso(addMonths(new Date("2026-01-15T00:00:00Z"), 1))).toBe("2026-02-15T00:00:00.000Z");
  });

  it("preserves the time of day and milliseconds", () => {
    expect(iso(addMonths(new Date("2026-01-31T23:45:12.345Z"), 1))).toBe(
      "2026-02-28T23:45:12.345Z",
    );
  });

  it("does not mutate the input date", () => {
    const input = new Date("2026-01-31T12:00:00Z");
    const before = input.getTime();

    addMonths(input, 1);

    expect(input.getTime()).toBe(before);
  });

  it("uses UTC calendar math for instants near a month boundary", () => {
    const input = new Date("2026-03-01T02:00:00Z");

    expect(iso(addMonths(input, 1))).toBe("2026-04-01T02:00:00.000Z");
  });
});

describe("addInterval", () => {
  it("adds one month for the monthly interval", () => {
    expect(iso(addInterval(new Date("2026-01-31T00:00:00Z"), "monthly"))).toBe(
      "2026-02-28T00:00:00.000Z",
    );
  });

  it("adds twelve months for the annual interval", () => {
    expect(iso(addInterval(new Date("2026-01-31T00:00:00Z"), "annual"))).toBe(
      "2027-01-31T00:00:00.000Z",
    );
  });

  it("clamps a leap day to the last day of the next year", () => {
    expect(iso(addInterval(new Date("2024-02-29T00:00:00Z"), "annual"))).toBe(
      "2025-02-28T00:00:00.000Z",
    );
  });

  it("does not mutate the input date", () => {
    const input = new Date("2026-01-31T12:00:00Z");
    const before = input.getTime();

    addInterval(input, "annual");

    expect(input.getTime()).toBe(before);
  });
});
