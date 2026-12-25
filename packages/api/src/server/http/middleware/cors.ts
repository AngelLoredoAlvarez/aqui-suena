// Origin policy for the three clients. CORS is a browser mechanism, not an
// authentication boundary: a missing Origin is allowed because React Native
// sends none, while an explicit unknown Origin is refused.

// Web dev server, plus both Tauri custom-protocol origins: `tauri://localhost`
// on Linux and macOS, `http://tauri.localhost` on Windows.
export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = [
  "http://localhost:3000",
  "tauri://localhost",
  "http://tauri.localhost",
];

export interface CorsDecision {
  allowed: boolean;
  origin: string | null;
}

function matchesAllowedOrigin(origin: string, allowedOrigin: string): boolean {
  const wildcard = allowedOrigin.indexOf("*");

  if (wildcard === -1) {
    return origin === allowedOrigin;
  }

  if (allowedOrigin.indexOf("*", wildcard + 1) !== -1) {
    return false;
  }

  const prefix = allowedOrigin.slice(0, wildcard);
  const suffix = allowedOrigin.slice(wildcard + 1);

  if (prefix.length === 0 && suffix.length === 0) {
    return false;
  }

  return (
    origin.length >= prefix.length + suffix.length &&
    origin.startsWith(prefix) &&
    origin.endsWith(suffix)
  );
}

export function resolveCors(
  origin: string | null,
  allowedOrigins: readonly string[],
): CorsDecision {
  if (origin === null) {
    return { allowed: true, origin: null };
  }

  return {
    allowed: allowedOrigins.some((allowedOrigin) => matchesAllowedOrigin(origin, allowedOrigin)),
    origin,
  };
}

export function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = { vary: "Origin" };
  if (origin === null) {
    return headers;
  }

  headers["access-control-allow-origin"] = origin;
  headers["access-control-allow-methods"] = "GET,POST,OPTIONS";
  headers["access-control-allow-headers"] = "content-type,authorization";
  return headers;
}

export function preflightHeaders(origin: string): Record<string, string> {
  return { ...corsHeaders(origin), "access-control-max-age": "600" };
}
