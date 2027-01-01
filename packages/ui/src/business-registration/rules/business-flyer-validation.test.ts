import { validateBusinessFlyer } from "@aqui-suena/ui/business-registration/rules/business-flyer-validation";
import { describe, expect, it } from "vitest";

describe("validateBusinessFlyer", () => {
  it("accepts a flyer with media ownership confirmed", () => {
    expect(validateBusinessFlyer({ hasFlyer: true, ownsMedia: true })).toEqual({});
  });

  it("requires the flyer and the media ownership confirmation", () => {
    expect(validateBusinessFlyer({ hasFlyer: false, ownsMedia: false })).toEqual({
      flyer: "required",
      ownsMedia: "required",
    });
    expect(validateBusinessFlyer({ hasFlyer: true, ownsMedia: false })).toEqual({
      ownsMedia: "required",
    });
    expect(validateBusinessFlyer({ hasFlyer: false, ownsMedia: true })).toEqual({
      flyer: "required",
    });
  });
});
