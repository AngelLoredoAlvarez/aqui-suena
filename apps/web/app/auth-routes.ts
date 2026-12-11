export const authRoutes = {
  signIn: "/login",
  createAccount: "/register",
  verifyEmail: "/verify-email",
  forgotPassword: "/forgot-password",
  recoverySent: "/recovery-sent",
  resetPassword: "/reset-password",
  passwordUpdated: "/password-updated",
} as const;

export function authEmailPath(route: string, email: string): string {
  return `${route}?${new URLSearchParams({ email }).toString()}`;
}

export function authEmailFromParam(value: string | null | undefined): string {
  return value?.trim() ?? "";
}
