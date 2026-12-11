import {
  authEmailFromParam,
  authEmailPath,
  authRoutes,
  authVariantFor,
} from "@aqui-suena/web/app/auth-routes";
import { describe, expect, it } from "vitest";

describe("auth routes", () => {
  it("defines every authentication path", () => {
    expect(authRoutes).toEqual({
      signIn: "/login",
      createAccount: "/register",
      verifyEmail: "/verify-email",
      forgotPassword: "/forgot-password",
      recoverySent: "/recovery-sent",
      resetPassword: "/reset-password",
      passwordUpdated: "/password-updated",
    });
  });

  it("maps viewport media flags to the shared variants", () => {
    expect(authVariantFor({ xl: true, md: true })).toBe("web");
    expect(authVariantFor({ xl: false, md: true })).toBe("tablet");
    expect(authVariantFor({ xl: false, md: false })).toBe("mobile");
    expect(authVariantFor({})).toBe("mobile");
  });

  it("builds an email query path", () => {
    expect(authEmailPath(authRoutes.verifyEmail, "hola@example.com")).toBe(
      "/verify-email?email=hola%40example.com",
    );
  });

  it("reads a trimmed email parameter", () => {
    expect(authEmailFromParam(" hola@example.com ")).toBe("hola@example.com");
    expect(authEmailFromParam(null)).toBe("");
    expect(authEmailFromParam(undefined)).toBe("");
  });
});
