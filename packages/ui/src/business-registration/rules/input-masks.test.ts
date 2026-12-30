import {
  BUSINESS_PHONE_MAX_DIGITS,
  formatPhoneMask,
  isValidBusinessName,
  phoneDigits,
  sanitizeBusinessName,
  sanitizePhoneInput,
} from "@aqui-suena/ui/business-registration/rules/input-masks";
import { describe, expect, it } from "vitest";

describe("phone input helpers", () => {
  it("extracts digits and keeps at most ten for the input", () => {
    expect(phoneDigits("(487) 107-8749")).toBe("4871078749");
    expect(sanitizePhoneInput("abc487 107 8749xyz123")).toBe("4871078749");
    expect(sanitizePhoneInput("1234567890123")).toHaveLength(BUSINESS_PHONE_MAX_DIGITS);
  });

  it("formats the progressive (###) ### #### mask", () => {
    expect(formatPhoneMask("")).toBe("");
    expect(formatPhoneMask("4")).toBe("(4");
    expect(formatPhoneMask("48")).toBe("(48");
    expect(formatPhoneMask("487")).toBe("(487");
    expect(formatPhoneMask("4871")).toBe("(487) 1");
    expect(formatPhoneMask("487107")).toBe("(487) 107");
    expect(formatPhoneMask("4871078")).toBe("(487) 107 8");
    expect(formatPhoneMask("4871078749")).toBe("(487) 107 8749");
    expect(formatPhoneMask("(487) 107 8749")).toBe("(487) 107 8749");
    expect(formatPhoneMask("487107874999")).toBe("(487) 107 8749");
  });
});

describe("business name helpers", () => {
  it("removes numbers and special characters while keeping letters and spaces", () => {
    expect(sanitizeBusinessName("Desayunos Casa Rosa 123!")).toBe("Desayunos Casa Rosa ");
    expect(sanitizeBusinessName("José & María #1")).toBe("José  María ");
    expect(sanitizeBusinessName("Ñoño's Café").toLowerCase()).toBe("ñoños café");
  });

  it("validates names with only unicode letters and spaces", () => {
    expect(isValidBusinessName("Desayunos Casa Rosa")).toBe(true);
    expect(isValidBusinessName("  José María  ")).toBe(true);
    expect(isValidBusinessName("Casa 123")).toBe(false);
    expect(isValidBusinessName("Casa & Rosa")).toBe(false);
    expect(isValidBusinessName("   ")).toBe(false);
  });
});
