export function authEmailPath(route: string, email: string): string {
  return `${route}?email=${encodeURIComponent(email)}`;
}

export function authEmailParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0]?.trim() ?? "";
  }

  return value?.trim() ?? "";
}
