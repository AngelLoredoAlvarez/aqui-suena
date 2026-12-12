import {
  assertFlyerReplacementAllowed,
  flyerCooldownEndsAt,
} from "@aqui-suena/api/domain/directory/rules/flyer-cooldown";
import { FlyerCooldownError } from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it } from "vitest";

const REPLACED_AT = new Date("2026-01-01T00:00:00Z");

describe("flyerCooldownEndsAt", () => {
  it("returns the 15-day deadline for Comunidad", () => {
    expect(flyerCooldownEndsAt("community", REPLACED_AT)).toEqual(new Date("2026-01-16T00:00:00Z"));
  });

  it("has no cooldown for paid plans", () => {
    expect(flyerCooldownEndsAt("trades", REPLACED_AT)).toBeNull();
    expect(flyerCooldownEndsAt("commerce", REPLACED_AT)).toBeNull();
  });
});

describe("assertFlyerReplacementAllowed", () => {
  it("rejects a replacement inside the Comunidad cooldown", () => {
    const now = new Date("2026-01-15T23:59:59Z");

    expect(() => assertFlyerReplacementAllowed("community", REPLACED_AT, now)).toThrow(
      FlyerCooldownError,
    );

    try {
      assertFlyerReplacementAllowed("community", REPLACED_AT, now);
    } catch (error) {
      expect(error).toMatchObject({
        code: "FLYER_REPLACEMENT_COOLDOWN",
        nextAllowedAt: new Date("2026-01-16T00:00:00Z"),
      });
    }
  });

  it("allows a replacement at the deadline and after it", () => {
    expect(() =>
      assertFlyerReplacementAllowed("community", REPLACED_AT, new Date("2026-01-16T00:00:00Z")),
    ).not.toThrow();
    expect(() =>
      assertFlyerReplacementAllowed("community", REPLACED_AT, new Date("2026-02-01T00:00:00Z")),
    ).not.toThrow();
  });

  it("always allows paid plans", () => {
    expect(() =>
      assertFlyerReplacementAllowed("trades", REPLACED_AT, new Date("2026-01-02T00:00:00Z")),
    ).not.toThrow();
  });
});
