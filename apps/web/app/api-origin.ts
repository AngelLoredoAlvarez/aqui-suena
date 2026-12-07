export function apiPreconnectOrigin(baseUrl: string | undefined): string | null {
  if (!baseUrl) {
    return null;
  }

  try {
    return new URL(baseUrl).origin;
  } catch {
    return null;
  }
}
