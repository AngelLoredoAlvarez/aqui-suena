import { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";
import {
  authEmailFromParam,
  webOAuthCallbackDestination,
  webOAuthErrorFromSearch,
  webOAuthLoginPath,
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
      oauthCallback: "/auth/callback",
    });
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

  it("reads and builds OAuth login error parameters", () => {
    expect(webOAuthLoginPath("unknown")).toBe("/login?oauth_error=unknown");
    expect(webOAuthLoginPath("cancelled")).toBe("/login?oauth_error=cancelled");
    expect(webOAuthErrorFromSearch("?oauth_error=too-many-attempts")).toBe("too-many-attempts");
    expect(webOAuthErrorFromSearch("?oauth_error=cancelled")).toBe("cancelled");
    expect(webOAuthErrorFromSearch("?oauth_error=unexpected")).toBe("unknown");
    expect(webOAuthErrorFromSearch("?email=hola%40example.com")).toBeNull();
    expect(webOAuthErrorFromSearch("")).toBeNull();
  });

  it("resolves the OAuth callback destination from URL errors and session status", () => {
    expect(
      webOAuthCallbackDestination({
        callbackUrl: "https://example.com/auth/callback?code=abc",
        status: "loading",
      }),
    ).toBeNull();
    expect(
      webOAuthCallbackDestination({
        callbackUrl: "https://example.com/auth/callback?code=abc",
        status: "authenticated",
      }),
    ).toBe("/");
    expect(
      webOAuthCallbackDestination({
        callbackUrl: "https://example.com/auth/callback?code=abc",
        status: "unauthenticated",
      }),
    ).toBe("/login?oauth_error=unknown");
    expect(
      webOAuthCallbackDestination({
        callbackUrl: "https://example.com/auth/callback?error=access_denied",
        status: "loading",
      }),
    ).toBe("/login?oauth_error=cancelled");
    expect(
      webOAuthCallbackDestination({
        callbackUrl: "https://example.com/auth/callback?error=server_error",
        status: "loading",
      }),
    ).toBe("/login?oauth_error=unknown");
  });
});
