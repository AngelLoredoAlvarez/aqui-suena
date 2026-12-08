import { resolveSupportIntent } from "@aqui-suena/api/domain/support/answer/resolve-support-intent";
import { describe, expect, it } from "vitest";

describe("resolveSupportIntent", () => {
  it("gates each intent on its capability flag", () => {
    const hours = resolveSupportIntent("a qué hora abren", {
      profile: false,
      directory: false,
    });

    expect(hours.wantsDirectory).toBe(false);
    expect(hours.directoryListing).toBe(false);

    const withDirectory = resolveSupportIntent("a qué hora abren", {
      profile: false,
      directory: true,
    });

    expect(withDirectory.wantsDirectory).toBe(true);
    expect(withDirectory.directoryListing).toBe(false);
  });

  it("resolves a profile intent only when the profile capability is on", () => {
    const withProfile = resolveSupportIntent("venden tacos", {
      profile: true,
      directory: true,
    });

    expect(withProfile.profile).toBe(true);

    const withoutProfile = resolveSupportIntent("venden tacos", {
      profile: false,
      directory: true,
    });

    expect(withoutProfile.profile).toBe(false);
    expect(withoutProfile.product).toBe(true);
  });

  it("selects the product query for a specific product intent", () => {
    const intent = resolveSupportIntent("venden tacos", {
      profile: true,
      directory: true,
    });

    expect(intent.product).toBe(true);
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery?.terms).toContain("taco");
  });

  it.each([
    "quiero desayunar tacos",
    "quiero comer tacos",
    "quiero cenar tacos",
    "quiero almorzar tacos",
  ])("routes %s to the directory with its product query", (message) => {
    const intent = resolveSupportIntent(message, {
      profile: true,
      directory: true,
    });

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.product).toBe(false);
    expect(intent.directoryProductQuery?.terms).toEqual(["taco"]);
    expect(intent.productSearchQuery?.terms).toEqual(["taco"]);
  });

  it("resolves to no queries for a message with no intent", () => {
    const intent = resolveSupportIntent("hola", { profile: true, directory: true });

    expect(intent.profile).toBe(false);
    expect(intent.wantsDirectory).toBe(false);
    expect(intent.product).toBe(false);
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery).toBeNull();
  });
});
