import { openingStateAt } from "@aqui-suena/api/domain/directory/contracts/listing";
import { describe, expect, it } from "vitest";

const mondayHours = [{ day: 1, openMinute: 8 * 60, closeMinute: 20 * 60 }];

describe("openingStateAt", () => {
  it("reports open with the current local time and the closing time", () => {
    const state = openingStateAt(
      mondayHours,
      "America/Mexico_City",
      new Date("2026-10-26T16:00:00Z"),
    );

    expect(state).toEqual({
      status: "open",
      currentLocalTime: "2026-10-26 10:00 AM",
      closesAt: "8:00 PM",
    });
  });

  it("includes the exact opening minute and excludes the exact closing minute", () => {
    const opened = openingStateAt(
      mondayHours,
      "America/Mexico_City",
      new Date("2026-10-26T14:00:00Z"),
    );

    const closed = openingStateAt(
      mondayHours,
      "America/Mexico_City",
      new Date("2026-10-27T02:00:00Z"),
    );

    expect(opened.status).toBe("open");
    expect(closed.status).toBe("closed");
    expect(closed.closesAt).toBeNull();
  });

  it("reports closed on a weekday without an hours row", () => {
    const state = openingStateAt(
      mondayHours,
      "America/Mexico_City",
      new Date("2026-10-27T16:00:00Z"),
    );

    expect(state.status).toBe("closed");
    expect(state.currentLocalTime).toBe("2026-10-27 10:00 AM");
  });

  it("keeps the overnight range open on both sides of midnight and closes at the next day", () => {
    const overnight = [{ day: 6, openMinute: 22 * 60, closeMinute: 2 * 60 }];

    const beforeMidnight = openingStateAt(
      overnight,
      "America/Mexico_City",
      new Date("2026-10-25T04:30:00Z"),
    );

    const afterMidnight = openingStateAt(
      overnight,
      "America/Mexico_City",
      new Date("2026-10-25T07:00:00Z"),
    );

    const afterClose = openingStateAt(
      overnight,
      "America/Mexico_City",
      new Date("2026-10-25T09:00:00Z"),
    );

    expect(beforeMidnight).toEqual({
      status: "open",
      currentLocalTime: "2026-10-24 10:30 PM",
      closesAt: "2:00 AM",
    });
    expect(afterMidnight).toEqual({
      status: "open",
      currentLocalTime: "2026-10-25 1:00 AM",
      closesAt: "2:00 AM",
    });
    expect(afterClose.status).toBe("closed");
  });

  it("reports unknown without weekly hours", () => {
    const state = openingStateAt([], "America/Mexico_City", new Date("2026-10-26T16:00:00Z"));

    expect(state).toEqual({
      status: "unknown",
      currentLocalTime: "2026-10-26 10:00 AM",
      closesAt: null,
    });
  });

  it("reports unknown for an invalid timezone", () => {
    const state = openingStateAt(mondayHours, "Not/AZone", new Date("2026-10-26T16:00:00Z"));

    expect(state).toEqual({
      status: "unknown",
      currentLocalTime: null,
      closesAt: null,
    });
  });

  it("treats an empty timezone as invalid", () => {
    const state = openingStateAt(mondayHours, "", new Date("2026-10-26T16:00:00Z"));

    expect(state.status).toBe("unknown");
  });

  it("treats an equal opening and closing minute as closed", () => {
    const allDay = [{ day: 1, openMinute: 9 * 60, closeMinute: 9 * 60 }];
    const state = openingStateAt(allDay, "America/Mexico_City", new Date("2026-10-26T16:00:00Z"));

    expect(state.status).toBe("closed");
    expect(state.closesAt).toBeNull();
  });

  it("uses each business timezone for the same instant", () => {
    const mexico = openingStateAt(
      mondayHours,
      "America/Mexico_City",
      new Date("2026-10-26T16:00:00Z"),
    );

    const tokyo = openingStateAt(mondayHours, "Asia/Tokyo", new Date("2026-10-26T16:00:00Z"));

    expect(mexico.status).toBe("open");
    expect(tokyo.status).toBe("closed");
    expect(tokyo.currentLocalTime).toBe("2026-10-27 1:00 AM");
  });

  it("uses the nearest closing time when a day has split shifts", () => {
    const split = [
      { day: 1, openMinute: 8 * 60, closeMinute: 12 * 60 },
      { day: 1, openMinute: 16 * 60, closeMinute: 20 * 60 },
    ];

    const midday = openingStateAt(split, "America/Mexico_City", new Date("2026-10-26T17:00:00Z"));

    const afternoon = openingStateAt(
      split,
      "America/Mexico_City",
      new Date("2026-10-26T22:00:00Z"),
    );

    expect(midday).toMatchObject({ status: "open", closesAt: "12:00 PM" });
    expect(afternoon).toMatchObject({ status: "open", closesAt: "8:00 PM" });
  });

  it("formats local midnight as 12:00 AM", () => {
    const midnight = [{ day: 1, openMinute: 0, closeMinute: 8 * 60 }];
    const state = openingStateAt(midnight, "America/Mexico_City", new Date("2026-10-26T06:00:00Z"));

    expect(state.status).toBe("open");
    expect(state.currentLocalTime).toBe("2026-10-26 12:00 AM");
    expect(state.closesAt).toBe("8:00 AM");
  });
});
