import {
  extractSupportLocation,
  matchedSupportLocation,
  matchesSupportLocation,
} from "@aqui-suena/api/domain/support/answer/support-location";
import { describe, expect, it } from "vitest";

describe("extractSupportLocation", () => {
  it.each([
    [
      "que tacos estan abiertos ahorita en rioverde",
      "rioverde",
      "que tacos estan abiertos ahorita",
    ],
    [
      "que tacos estan abiertos ahorita en el municipio de rioverde",
      "rioverde",
      "que tacos estan abiertos ahorita",
    ],
    [
      "que tacos estan abiertos ahorita en la ciudad de rioverde",
      "rioverde",
      "que tacos estan abiertos ahorita",
    ],
    [
      "que tacos estan abiertos ahorita en ciudad fernandez",
      "ciudad fernandez",
      "que tacos estan abiertos ahorita",
    ],
    [
      "que tacos estan abiertos ahorita en cd fernandez y mandan a domicilio",
      "cd fernandez",
      "que tacos estan abiertos ahorita y mandan a domicilio",
    ],
    ["dame la lista de plomeros de rioverde", "rioverde", "dame la lista de plomeros"],
    ["dame la lista de plomeros de rio verde", "rioverde", "dame la lista de plomeros"],
  ])("extracts the city or municipality from %s", (message, location, remainingText) => {
    expect(extractSupportLocation(message)).toEqual({ location, remainingText });
  });

  it("returns null when the message has no city or municipality", () => {
    expect(extractSupportLocation("que tacos estan abiertos ahorita")).toBeNull();
    expect(extractSupportLocation("que tacos abren en la manana")).toBeNull();
    expect(extractSupportLocation("quiero cenar tacos")).toBeNull();
  });

  it("extracts every filter from a combined mexican spanish question", () => {
    expect(extractSupportLocation("que tacos abiertos en rioverde y mandan a domicilio")).toEqual({
      location: "rioverde",
      remainingText: "que tacos abiertos y mandan a domicilio",
    });
  });
});

describe("matchesSupportLocation", () => {
  const rioverde = "Calle Hidalgo #120, Zona Centro, Rioverde, San Luis Potosí";
  const ciudadFernandez = "Calle Juárez #10, Centro, Ciudad Fernández, San Luis Potosí";

  it("matches the city or municipality in the address", () => {
    expect(matchesSupportLocation(rioverde, "rioverde")).toBe(true);
    expect(matchesSupportLocation(rioverde, "rio verde")).toBe(true);
    expect(matchesSupportLocation(ciudadFernandez, "ciudad fernandez")).toBe(true);
    expect(matchesSupportLocation(ciudadFernandez, "cd fernandez")).toBe(true);
  });

  it("does not match another city and ignores a null address", () => {
    expect(matchesSupportLocation(rioverde, "ciudad fernandez")).toBe(false);
    expect(matchesSupportLocation(ciudadFernandez, "rioverde")).toBe(false);
    expect(matchesSupportLocation(null, "rioverde")).toBe(false);
  });

  it("returns the original address segment as the display label", () => {
    expect(matchedSupportLocation(rioverde, "rioverde")).toBe("Rioverde");
    expect(matchedSupportLocation(rioverde, "rio verde")).toBe("Rioverde");
    expect(matchedSupportLocation(ciudadFernandez, "cd fernandez")).toBe("Ciudad Fernández");
    expect(matchedSupportLocation(rioverde, "ciudad fernandez")).toBeNull();
  });
});
