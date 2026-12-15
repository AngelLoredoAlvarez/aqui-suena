export function authEmailFromParam(value: string | null | undefined): string {
  return value?.trim() ?? "";
}
