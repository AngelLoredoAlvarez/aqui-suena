import { DEFAULT_ALLOWED_ORIGINS } from "@aqui-suena/api/server/http/middleware/cors";

// Extra origins come from the environment so a production web domain needs no
// code change. An absent or empty variable keeps the platform defaults.
export function parseAllowedOrigins(raw: string | undefined): readonly string[] {
  if (raw === undefined) {
    return DEFAULT_ALLOWED_ORIGINS;
  }

  const origins = raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length === 0 ? DEFAULT_ALLOWED_ORIGINS : [...new Set(origins)];
}
