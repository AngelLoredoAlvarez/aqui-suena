import type { AuthVariant } from "@aqui-suena/ui/auth";

export const authRoutes = {
  signIn: "/login",
  createAccount: "/register",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  recoverySent: "/recovery-sent",
  resetPassword: "/reset-password",
  passwordUpdated: "/password-updated",
} as const;

export function authVariantFor(media: { md?: boolean; xl?: boolean }): AuthVariant {
  if (media.xl === true) {
    return "web";
  }

  return media.md === true ? "tablet" : "mobile";
}

export function authEmailPath(route: string, email: string): string {
  return `${route}?${new URLSearchParams({ email }).toString()}`;
}

export function authEmailFromParam(value: string | null | undefined): string {
  return value?.trim() ?? "";
}
