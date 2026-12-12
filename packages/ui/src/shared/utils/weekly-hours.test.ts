import { groupWeeklyHours } from "@aqui-suena/ui/shared/utils/weekly-hours";
import { describe, expect, it } from "vitest";

const DISPLAY_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

describe("groupWeeklyHours", () => {
  it("groups consecutive days with the same ranges", () => {
    const hours = [1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      openMinute: 9 * 60,
      closeMinute: 17 * 60,
    }));

    expect(groupWeeklyHours(hours, DISPLAY_DAYS)).toEqual([
      {
        start: 1,
        end: 6,
        ranges: [{ openMinute: 9 * 60, closeMinute: 17 * 60 }],
      },
    ]);
  });

  it("keeps every range of a split shift and merges matching days", () => {
    const hours = [
      { day: 1, openMinute: 16 * 60, closeMinute: 20 * 60 },
      { day: 1, openMinute: 9 * 60, closeMinute: 13 * 60 },
      { day: 2, openMinute: 9 * 60, closeMinute: 13 * 60 },
      { day: 2, openMinute: 16 * 60, closeMinute: 20 * 60 },
    ];

    expect(groupWeeklyHours(hours, DISPLAY_DAYS)).toEqual([
      {
        start: 1,
        end: 2,
        ranges: [
          { openMinute: 9 * 60, closeMinute: 13 * 60 },
          { openMinute: 16 * 60, closeMinute: 20 * 60 },
        ],
      },
    ]);
  });

  it("does not merge days across a missing day", () => {
    const hours = [
      { day: 1, openMinute: 9 * 60, closeMinute: 17 * 60 },
      { day: 3, openMinute: 9 * 60, closeMinute: 17 * 60 },
    ];

    expect(groupWeeklyHours(hours, DISPLAY_DAYS)).toEqual([
      { start: 1, end: 1, ranges: [{ openMinute: 9 * 60, closeMinute: 17 * 60 }] },
      { start: 3, end: 3, ranges: [{ openMinute: 9 * 60, closeMinute: 17 * 60 }] },
    ]);
  });

  it("returns an empty list without hours", () => {
    expect(groupWeeklyHours([], DISPLAY_DAYS)).toEqual([]);
  });
});
