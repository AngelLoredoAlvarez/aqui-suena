import {
  authPostForgotPasswordPath,
  authPostOAuthPath,
  authPostPasswordUpdatePath,
  authPostRegisterPath,
  authPostVerifyPath,
  authRoutes,
} from "@aqui-suena/ui/auth/routes";
import type { AuthSessionSnapshot } from "@aqui-suena/ui/auth/types";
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

  it("sends already-authenticated sign-ups to the business registration flow", () => {
    expect(authPostRegisterPath({ status: "authenticated", session }, "hola@example.com")).toBe(
      "/owner/register",
    );
  });

  it("does not navigate when sign-up fails", () => {
    expect(
      authPostRegisterPath({ status: "error", error: "email-in-use" }, "hola@example.com"),
    ).toBeNull();
  });

  it("sends verified OTP sessions to the business registration flow and keeps failures in place", () => {
    expect(authPostVerifyPath({ status: "verified", session })).toBe("/owner/register");
    expect(authPostVerifyPath({ status: "error", error: "invalid-code" })).toBeNull();
  });

  it("sends password recovery requests to the sent confirmation and keeps failures in place", () => {
    expect(authPostForgotPasswordPath(null, " hola@example.com ")).toBe(
      "/recovery-sent?email=hola%40example.com",
    );
    expect(authPostForgotPasswordPath("too-many-attempts", "hola@example.com")).toBeNull();
  });

  it("sends updated passwords to the confirmation and keeps failures in place", () => {
    expect(authPostPasswordUpdatePath(null)).toBe("/password-updated");
    expect(authPostPasswordUpdatePath("weak-password")).toBeNull();
  });

  it("defines the shared OAuth callback route", () => {
    expect(authRoutes.oauthCallback).toBe("/auth/callback");
  });

  it("sends completed OAuth sign-ins to the landing page and keeps failures in place", () => {
    expect(authPostOAuthPath(null)).toBe("/");
    expect(authPostOAuthPath("cancelled")).toBeNull();
    expect(authPostOAuthPath("too-many-attempts")).toBeNull();
    expect(authPostOAuthPath("unknown")).toBeNull();
  });
});
