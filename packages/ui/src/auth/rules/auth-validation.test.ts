import {
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateLogin,
  validateNewPassword,
  validateOtpCode,
  validatePassword,
  validatePasswordConfirmation,
  validateRegistration,
} from "@aqui-suena/ui/auth/rules/auth-validation";
import { describe, expect, it } from "vitest";

describe("auth validation", () => {
  it("requires a non-empty email", () => {
    expect(validateEmail("  ")).toBe("required");
  });

  it("rejects malformed emails", () => {
    expect(validateEmail("hola")).toBe("invalid-email");
    expect(validateEmail("hola@")).toBe("invalid-email");
    expect(validateEmail("hola@example")).toBe("invalid-email");
    expect(validateEmail("hola @example.com")).toBe("invalid-email");
  });

  it("accepts a valid email", () => {
    expect(validateEmail("hola@example.com")).toBeNull();
  });

  it("requires a password and enforces the minimum length", () => {
    expect(validatePassword("")).toBe("required");
    expect(validatePassword("a".repeat(PASSWORD_MIN_LENGTH - 1))).toBe("password-too-short");
    expect(validatePassword("a".repeat(PASSWORD_MIN_LENGTH))).toBeNull();
  });

  it("requires the confirmation to match", () => {
    expect(validatePasswordConfirmation("secret123", "")).toBe("required");
    expect(validatePasswordConfirmation("secret123", "secret456")).toBe("password-mismatch");
    expect(validatePasswordConfirmation("secret123", "secret123")).toBeNull();
  });

  it("accepts only six digit codes", () => {
    expect(validateOtpCode("")).toBe("required");
    expect(validateOtpCode("12345")).toBe("code-invalid");
    expect(validateOtpCode("1234567")).toBe("code-invalid");
    expect(validateOtpCode("12345a")).toBe("code-invalid");
    expect(validateOtpCode("123456")).toBeNull();
  });

  it("aggregates login errors by field", () => {
    expect(validateLogin({ email: "", password: "" })).toEqual({
      email: "required",
      password: "required",
    });
    expect(validateLogin({ email: "hola@example.com", password: "secret123" })).toEqual({});
  });

  it("aggregates registration errors by field", () => {
    expect(
      validateRegistration({ email: "hola", password: "short", confirmation: "other" }),
    ).toEqual({
      email: "invalid-email",
      password: "password-too-short",
      confirmation: "password-mismatch",
    });
  });

  it("aggregates new password errors by field", () => {
    expect(validateNewPassword({ password: "", confirmation: "" })).toEqual({
      password: "required",
      confirmation: "required",
    });
  });
});
