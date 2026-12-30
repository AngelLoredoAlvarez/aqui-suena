import {
  BUSINESS_COUNTRIES,
  businessCountryDialCode,
  businessCountryFlag,
  businessCountryName,
  DEFAULT_BUSINESS_COUNTRY,
  filterBusinessCountries,
  resolveBusinessCountry,
} from "@aqui-suena/ui/business-registration/country-codes";
import { describe, expect, it } from "vitest";

describe("business country codes", () => {
  it("defaults to Mexico with its calling code", () => {
    expect(DEFAULT_BUSINESS_COUNTRY).toBe("MX");
    expect(resolveBusinessCountry(DEFAULT_BUSINESS_COUNTRY)).toMatchObject({
      iso: "MX",
      dialCode: "52",
    });
    expect(businessCountryDialCode("MX")).toBe("+52");
  });

  it("falls back to Mexico for an unknown or empty country", () => {
    expect(resolveBusinessCountry("ZZ").iso).toBe("MX");
    expect(resolveBusinessCountry(null).iso).toBe("MX");
    expect(resolveBusinessCountry(undefined).iso).toBe("MX");
  });

  it("lists unique ISO codes with calling codes and localized names", () => {
    const isos = BUSINESS_COUNTRIES.map((country) => country.iso);
    expect(new Set(isos).size).toBe(isos.length);
    expect(isos.length).toBeGreaterThan(20);

    const usa = resolveBusinessCountry("US");
    expect(businessCountryDialCode("US")).toBe("+1");
    expect(businessCountryName(usa, "es")).toBe("Estados Unidos");
    expect(businessCountryName(usa, "en")).toBe("United States");
  });

  it("filters countries by name ignoring accents and case", () => {
    const isos = (query: string, locale: "es" | "en" = "es") =>
      filterBusinessCountries(query, locale).map((country) => country.iso);

    expect(isos("peru")).toEqual(["PE"]);
    expect(isos("PERU", "en")).toEqual(["PE"]);
    expect(isos("paises bajos")).toEqual(["NL"]);
    expect(isos("republica dominicana")).toEqual(["DO"]);
    expect(isos("espana")).toEqual(["ES"]);
    expect(isos("  ")).toHaveLength(BUSINESS_COUNTRIES.length);
    expect(isos("zzz")).toEqual([]);
  });

  it("builds the flag emoji for two-letter ISO codes", () => {
    expect(businessCountryFlag("MX")).toBe("🇲🇽");
    expect(businessCountryFlag("pe")).toBe("🇵🇪");
    expect(businessCountryFlag("USA")).toBe("");
  });
});
