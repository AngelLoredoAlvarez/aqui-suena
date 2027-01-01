import { formatSupportMessageTimestamp } from "@aqui-suena/ui/support-chat/message-timestamp";
import { describe, expect, it } from "vitest";

describe("formatSupportMessageTimestamp", () => {
  const date = new Date(2026, 11, 15, 17, 45);

  it("formats the date and time in Spanish", () => {
    expect(formatSupportMessageTimestamp(date.toISOString(), "es")).toBe("15 dic 2026, 5:45 p.m.");
  });

  it("formats the date and time in English", () => {
    expect(formatSupportMessageTimestamp(date.toISOString(), "en")).toBe("Dec 15, 2026, 5:45 PM");
  });

  it("returns null for an invalid timestamp", () => {
    expect(formatSupportMessageTimestamp("not-a-date", "es")).toBeNull();
  });
});
