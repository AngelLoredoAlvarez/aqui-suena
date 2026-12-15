import { formatSupportMessageTimestamp } from "@aqui-suena/ui/support-chat/message-timestamp";
import { describe, expect, it } from "vitest";

describe("formatSupportMessageTimestamp", () => {
  const date = new Date(2026, 11, 15, 17, 45);

  it("formats the date and time in Spanish", () => {
    const expected = new Intl.DateTimeFormat("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);

    expect(formatSupportMessageTimestamp(date.toISOString(), "es")).toBe(expected);
  });

  it("formats the date and time in English", () => {
    const expected = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);

    expect(formatSupportMessageTimestamp(date.toISOString(), "en")).toBe(expected);
  });

  it("returns null for an invalid timestamp", () => {
    expect(formatSupportMessageTimestamp("not-a-date", "es")).toBeNull();
  });
});
