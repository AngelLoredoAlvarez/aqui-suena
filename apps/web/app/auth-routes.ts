export { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";

export function authEmailFromParam(value: string | null | undefined): string {
  return value?.trim() ?? "";
}
