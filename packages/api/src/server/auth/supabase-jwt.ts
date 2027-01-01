import { egressSignal } from "@aqui-suena/api/shared/egress";

export type SupabaseJwtClaims = {
  readonly sub: string;
  readonly email: string | null;
  readonly accountId: string | null;
};

export type SupabaseJwtVerifier = (token: string) => Promise<SupabaseJwtClaims | null>;

export type SupabaseJwtVerifierOptions = {
  readonly jwksUrl: string;
  readonly fetchFn?: typeof fetch;
  readonly now?: () => number;
  readonly cacheTtlMs?: number;
  readonly refreshCooldownMs?: number;
};

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_REFRESH_COOLDOWN_MS = 30 * 1000;

type Jwk = JsonWebKey & { readonly kid?: string; readonly alg?: string };

const JOSE_ALGORITHMS: Readonly<
  Record<
    string,
    { importAlg: SubtleCryptoImportKeyAlgorithm; verifyAlg: SubtleCryptoSignAlgorithm }
  >
> = {
  RS256: {
    importAlg: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    verifyAlg: { name: "RSASSA-PKCS1-v1_5" },
  },
  ES256: {
    importAlg: { name: "ECDSA", namedCurve: "P-256" },
    verifyAlg: { name: "ECDSA", hash: "SHA-256" },
  },
};

function base64UrlToBytes(segment: string): Uint8Array {
  const normalized = segment.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);

  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeJsonSegment(segment: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment)));

    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function importKey(jwk: Jwk): Promise<CryptoKey | null> {
  const alg = jwk.alg ?? (jwk.kty === "RSA" ? "RS256" : "ES256");
  const algorithm = JOSE_ALGORITHMS[alg];

  if (algorithm === undefined) return null;

  try {
    return await crypto.subtle.importKey("jwk", jwk, algorithm.importAlg, false, ["verify"]);
  } catch {
    return null;
  }
}

function claimsFromPayload(payload: Record<string, unknown>): SupabaseJwtClaims | null {
  if (typeof payload.sub !== "string") return null;

  const appMetadata =
    typeof payload.app_metadata === "object" && payload.app_metadata !== null
      ? (payload.app_metadata as Record<string, unknown>)
      : {};

  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : null,
    accountId: typeof appMetadata.account_id === "string" ? appMetadata.account_id : null,
  };
}

export function createSupabaseJwtVerifier(
  options: SupabaseJwtVerifierOptions,
): SupabaseJwtVerifier {
  const fetchFn = options.fetchFn ?? fetch;
  const now = options.now ?? Date.now;
  const cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const refreshCooldownMs = options.refreshCooldownMs ?? DEFAULT_REFRESH_COOLDOWN_MS;

  let keys: Map<string, CryptoKey> = new Map();
  let fetchedAt = Number.NEGATIVE_INFINITY;

  async function refresh(): Promise<boolean> {
    try {
      const response = await fetchFn(options.jwksUrl, { signal: egressSignal() });

      if (!response.ok) return false;

      const document = (await response.json()) as { keys?: Jwk[] };
      const imported = new Map<string, CryptoKey>();

      for (const jwk of document.keys ?? []) {
        if (typeof jwk.kid !== "string") continue;

        const key = await importKey(jwk);

        if (key !== null) imported.set(jwk.kid, key);
      }

      keys = imported;
      fetchedAt = now();

      return true;
    } catch {
      return false;
    }
  }

  return async function verify(token: string): Promise<SupabaseJwtClaims | null> {
    const parts = token.split(".");

    if (parts.length !== 3) return null;

    const header = decodeJsonSegment(parts[0] as string);
    const payload = decodeJsonSegment(parts[1] as string);

    if (header === null || payload === null) return null;

    const alg = typeof header.alg === "string" ? header.alg : "";
    const kid = typeof header.kid === "string" ? header.kid : "";

    if (JOSE_ALGORITHMS[alg] === undefined || kid.length === 0) return null;

    if (typeof payload.exp !== "number" || payload.exp * 1000 <= now()) return null;

    if (now() - fetchedAt > cacheTtlMs) await refresh();

    let key = keys.get(kid);

    if (key === undefined && now() - fetchedAt > refreshCooldownMs) {
      await refresh();
      key = keys.get(kid);
    }

    if (key === undefined) return null;

    try {
      const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
      const signature = base64UrlToBytes(parts[2] as string);
      const algorithm = JOSE_ALGORITHMS[alg] as {
        importAlg: SubtleCryptoImportKeyAlgorithm;
        verifyAlg: SubtleCryptoSignAlgorithm;
      };
      const valid = await crypto.subtle.verify(algorithm.verifyAlg, key, signature, data);

      return valid ? claimsFromPayload(payload) : null;
    } catch {
      return null;
    }
  };
}
