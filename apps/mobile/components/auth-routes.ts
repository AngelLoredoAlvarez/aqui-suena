export { authEmailPath, authRoutes } from "@aqui-suena/ui/auth/routes";

export function authEmailParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0]?.trim() ?? "";
  }

  return value?.trim() ?? "";
}
