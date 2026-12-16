import type { AuthSessionSnapshot } from "@aqui-suena/ui/auth";
import { authPostRegisterPath, authPostVerifyPath } from "@aqui-suena/web/app/auth-flow";
import { describe, expect, it } from "vitest";

const session: AuthSessionSnapshot = {
  status: "authenticated",
  accessToken: "token",
  user: { id: "user-1", email: "hola@example.com" },
};

describe("auth flow destinations", () => {
  it("sends sign-ups that need verification to the verify-email route", () => {
    expect(authPostRegisterPath({ status: "verification-required" }, " hola@example.com ")).toBe(
      "/verify-email?email=hola%40example.com",
    );
  });

  it("sends already-authenticated sign-ups to the landing page", () => {
    expect(authPostRegisterPath({ status: "authenticated", session }, "hola@example.com")).toBe(
      "/",
    );
  });

  it("does not navigate when sign-up fails", () => {
    expect(
      authPostRegisterPath({ status: "error", error: "email-in-use" }, "hola@example.com"),
    ).toBeNull();
  });

  it("sends verified OTP sessions to the landing page and keeps failures in place", () => {
    expect(authPostVerifyPath({ status: "verified", session })).toBe("/");
    expect(authPostVerifyPath({ status: "error", error: "invalid-code" })).toBeNull();
  });
});
