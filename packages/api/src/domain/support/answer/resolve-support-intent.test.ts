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

  it.each([
    "Busca negocios a domicilio",
    "Buscá negocios a domicilio",
    "Encuentra negocios con envíos a domicilio",
    "Quiere negocios a domicilio",
    "Busca negocios que hagan envíos a domicilio",
  ])("routes %s to a delivery directory request without a product query", (message) => {
    const intent = resolveSupportIntent(message, {
      profile: true,
      directory: true,
    });

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.directoryDelivery).toBe(true);
    expect(intent.product).toBe(false);
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery).toBeNull();
  });

  it("keeps search verbs as product intent when there is product content", () => {
    const intent = resolveSupportIntent("Busca una bicicleta", {
      profile: true,
      directory: false,
    });

    expect(intent.product).toBe(true);
    expect(intent.productSearchQuery?.terms).toEqual(["bicicleta"]);
  });

  it("resolves to no queries for a message with no intent", () => {
    const intent = resolveSupportIntent("hola", { profile: true, directory: true });

    expect(intent.profile).toBe(false);
    expect(intent.wantsDirectory).toBe(false);
    expect(intent.product).toBe(false);
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery).toBeNull();
  });

  it("marks cheapest product questions", () => {
    const directory = resolveSupportIntent(
      "quiero cenar amburguesas, ¿cuales son las hamburguesas más baratas?",
      { profile: true, directory: true },
    );

    expect(directory.wantsDirectory).toBe(true);
    expect(directory.cheapestProduct).toBe(true);
    expect(directory.directoryProductQuery?.terms).toEqual(["hamburguesa"]);

    const product = resolveSupportIntent("¿cuáles son las hamburguesas más baratas?", {
      profile: true,
      directory: true,
    });

    expect(product.product).toBe(true);
    expect(product.cheapestProduct).toBe(true);
    expect(product.productSearchQuery?.terms).toEqual(["hamburguesa"]);
  });

  it("leaves cheapestProduct false for normal product questions", () => {
    const intent = resolveSupportIntent("venden tacos", { profile: true, directory: true });

    expect(intent.cheapestProduct).toBe(false);
  });

  it("routes trade category questions to a classified directory listing", () => {
    const intent = resolveSupportIntent("dame la lista de plomeros", {
      profile: true,
      directory: true,
    });

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.directoryListing).toBe(true);
    expect(intent.product).toBe(false);
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.directoryClassification).toMatchObject({
      category: "trades",
      subcategory: "plumber",
      labelEs: "plomeros",
      labelEn: "plumbers",
    });
  });

  it("corrects a directory classification typo before resolving the product intent", () => {
    const intent = resolveSupportIntent("dame la lista de ploremos que esten abiertos", {
      profile: true,
      directory: true,
    });

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.directoryListing).toBe(false);
    expect(intent.product).toBe(false);
    expect(intent.directoryClassification).toMatchObject({
      category: "trades",
      subcategory: "plumber",
      labelEs: "plomeros",
      labelEn: "plumbers",
    });
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery).toBeNull();
    expect(intent.directoryClassificationUnresolved).toBe(false);
  });

  it("marks conflicting directory classification typos as unresolved instead of a product query", () => {
    const intent = resolveSupportIntent(
      "dame la lista de ploremos y electricidtas que esten abiertos",
      { profile: true, directory: true },
    );

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.product).toBe(false);
    expect(intent.directoryClassification).toBeNull();
    expect(intent.directoryClassificationUnresolved).toBe(true);
  });

  it("marks delivery requests in the directory intent", () => {
    const intent = resolveSupportIntent("que tacos estan abiertos ahorita y mandan a domicilio", {
      profile: true,
      directory: true,
    });

    expect(intent.wantsDirectory).toBe(true);
    expect(intent.directoryDelivery).toBe(true);
    expect(intent.directoryProductQuery?.terms).toEqual(["taco"]);
    expect(intent.product).toBe(false);

    const plain = resolveSupportIntent("quiero cenar tacos", {
      profile: true,
      directory: true,
    });

    expect(plain.directoryDelivery).toBe(false);
  });

  it("keeps a resolved classification keyword out of the product query", () => {
    const intent = resolveSupportIntent("negocios de plomería que abren mañana", {
      profile: true,
      directory: true,
    });

    expect(intent.directoryClassification).toMatchObject({
      category: "trades",
      subcategory: "plumber",
    });
    expect(intent.directoryProductQuery).toBeNull();
    expect(intent.productSearchQuery).toBeNull();
  });

  it("keeps a product-like classification keyword in the product query", () => {
    const intent = resolveSupportIntent("Necesito un aire acondicionado", {
      profile: true,
      directory: true,
    });

    expect(intent.directoryClassification).toMatchObject({
      category: "trades",
      subcategory: "hvac",
    });
    expect(intent.directoryProductQuery?.terms).toEqual(["aire", "acondicionado"]);
  });

  it("extracts the after-time filter without polluting the product query", () => {
    const intent = resolveSupportIntent("que negocios de tacos abren mañana despues de las 10 am", {
      profile: true,
      directory: true,
    });

    expect(intent.directoryAfterMinute).toBe(600);
    expect(intent.directoryProductQuery).toMatchObject({
      terms: ["taco"],
      displayPhrase: "tacos",
    });
  });

  it("strips both a resolved classification and the after-time phrase", () => {
    const intent = resolveSupportIntent(
      "que negocios de plomería abren mañana después de las 10 am",
      { profile: true, directory: true },
    );

    expect(intent.directoryClassification).toMatchObject({
      category: "trades",
      subcategory: "plumber",
    });
    expect(intent.directoryAfterMinute).toBe(600);
    expect(intent.directoryProductQuery).toBeNull();
  });
});
