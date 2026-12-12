import { protectedProcedure, publicProcedure, router } from "@aqui-suena/api/server/trpc/trpc";
import {
  ConflictError,
  DataIntegrityError,
  FlyerCooldownError,
  NotFoundError,
  UpgradeRequired,
  ValidationError,
} from "@aqui-suena/api/shared/domain-error";
import { describe, expect, it, vi } from "vitest";

describe("protectedProcedure", () => {
  it("throws UNAUTHORIZED when no user in context", async () => {
    const r = router({ ping: protectedProcedure.query(() => "pong") });

    const caller = r.createCaller({ user: null });

    await expect(caller.ping()).rejects.toThrow(/UNAUTHORIZED/);
  });

  it("allows access when user is present", async () => {
    const r = router({ ping: protectedProcedure.query(() => "pong") });

    const caller = r.createCaller({ user: { id: "u1", accountId: "acc-1" } });

    expect(await caller.ping()).toBe("pong");
  });
});

describe("DataIntegrityError mapping", () => {
  it("answers a generic INTERNAL_SERVER_ERROR and logs the field, not the value", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = router({
      broken: publicProcedure.query(() => {
        throw new DataIntegrityError("planId", "enterprise");
      }),
    });
    const caller = r.createCaller({ user: null });

    await expect(caller.broken()).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal server error",
    });
    expect(log).toHaveBeenCalledWith("Data integrity error", { field: "planId" });

    log.mockRestore();
  });

  it.each([
    [new ValidationError("Invalid input"), "BAD_REQUEST"],
    [new NotFoundError("Missing entity"), "NOT_FOUND"],
    [new ConflictError("Wrong state"), "CONFLICT"],
  ])("maps %s to %s", async (error, code) => {
    const r = router({
      broken: publicProcedure.query(() => {
        throw error;
      }),
    });
    const caller = r.createCaller({ user: null });

    await expect(caller.broken()).rejects.toMatchObject({ code, message: error.message });
  });
});

describe("UpgradeRequired mapping", () => {
  it("answers FORBIDDEN with the UPGRADE_REQUIRED prefix and its hint", async () => {
    const r = router({
      gated: publicProcedure.query(() => {
        throw new UpgradeRequired("billing.upgradeRequired.productCreate");
      }),
    });
    const caller = r.createCaller({ user: null });

    await expect(caller.gated()).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "UPGRADE_REQUIRED: billing.upgradeRequired.productCreate",
    });
  });
});

describe("FlyerCooldownError mapping", () => {
  it("answers CONFLICT with the code and the next allowed date", async () => {
    const nextAllowedAt = new Date("2026-01-16T00:00:00Z");

    const r = router({
      gated: publicProcedure.query(() => {
        throw new FlyerCooldownError(nextAllowedAt);
      }),
    });

    const caller = r.createCaller({ user: null });

    await expect(caller.gated()).rejects.toMatchObject({
      code: "CONFLICT",
      message: `FLYER_REPLACEMENT_COOLDOWN: ${nextAllowedAt.toISOString()}`,
    });
  });
});
