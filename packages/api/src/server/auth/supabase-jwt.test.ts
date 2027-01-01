import {
  createSupabaseJwtVerifier,
  type SupabaseJwtClaims,
} from "@aqui-suena/api/server/auth/supabase-jwt";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NOW_MS = 1_800_000_000_000;
const NOW_SECONDS = Math.floor(NOW_MS / 1000);

function base64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

async function makeKeyPair(): Promise<CryptoKeyPair> {
  return (await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
}

type TestJwk = JsonWebKey & { kid: string; alg: string };

async function publicJwk(key: CryptoKey, kid: string): Promise<TestJwk> {
  const jwk = (await crypto.subtle.exportKey("jwk", key)) as TestJwk;

  return { ...jwk, kid, alg: "RS256", use: "sig" };
}

async function signJwt(
  privateKey: CryptoKey,
  payload: Record<string, unknown>,
  header: Record<string, unknown> = { alg: "RS256", kid: "key-1", typ: "JWT" },
): Promise<string> {
  const head = base64Url(new TextEncoder().encode(JSON.stringify(header)));
  const body = base64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const data = new TextEncoder().encode(`${head}.${body}`);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, data);

  return `${head}.${body}.${base64Url(new Uint8Array(signature))}`;
}

function claims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sub: "user-1",
    email: "owner@example.com",
    app_metadata: { account_id: "acc-1" },
    exp: NOW_SECONDS + 3600,
    ...overrides,
  };
}

let keyPair: CryptoKeyPair;
let jwk: TestJwk;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW_MS);
  keyPair = await makeKeyPair();
  jwk = await publicJwk(keyPair.publicKey, "key-1");
});

afterEach(() => {
  vi.useRealTimers();
});

function jwksFetch(keys: TestJwk[] = [jwk]) {
  return vi.fn(
    async () => new Response(JSON.stringify({ keys }), { status: 200 }),
  ) as unknown as typeof fetch & { mock: { calls: unknown[] } };
}

describe("createSupabaseJwtVerifier", () => {
  it("verifies an RS256 token against the JWKS and maps its claims", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    const token = await signJwt(keyPair.privateKey, claims());
    const result = await verify(token);

    expect(result).toEqual<SupabaseJwtClaims>({
      sub: "user-1",
      email: "owner@example.com",
      accountId: "acc-1",
    });
  });

  it("rejects an expired token", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    const token = await signJwt(keyPair.privateKey, claims({ exp: NOW_SECONDS - 1 }));

    expect(await verify(token)).toBeNull();
  });

  it("rejects a token signed by another key", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });
    const other = await makeKeyPair();

    const token = await signJwt(other.privateKey, claims());

    expect(await verify(token)).toBeNull();
  });

  it("rejects tokens that are not asymmetric JWKS tokens", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    const token = await signJwt(keyPair.privateKey, claims(), { alg: "HS256", kid: "key-1" });

    expect(await verify(token)).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("rejects malformed tokens without touching the network", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    expect(await verify("not-a-jwt")).toBeNull();
    expect(await verify("a.b")).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("caches the JWKS across verifications", async () => {
    const fetchFn = jwksFetch();
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    const first = await signJwt(keyPair.privateKey, claims());
    const second = await signJwt(keyPair.privateKey, claims({ sub: "user-2" }));

    expect(await verify(first)).not.toBeNull();
    expect(await verify(second)).not.toBeNull();
    expect(fetchFn.mock.calls).toHaveLength(1);
  });

  it("refreshes the JWKS once for an unknown kid after the cooldown", async () => {
    const rotated = await makeKeyPair();
    const rotatedJwk = await publicJwk(rotated.publicKey, "key-2");
    let calls = 0;
    const fetchFn = vi.fn(async () => {
      calls += 1;

      return new Response(JSON.stringify({ keys: calls === 1 ? [jwk] : [jwk, rotatedJwk] }), {
        status: 200,
      });
    }) as unknown as typeof fetch;

    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });
    const oldToken = await signJwt(keyPair.privateKey, claims());
    const rotatedToken = await signJwt(rotated.privateKey, claims(), {
      alg: "RS256",
      kid: "key-2",
      typ: "JWT",
    });

    expect(await verify(oldToken)).not.toBeNull();
    expect(await verify(rotatedToken)).toBeNull();

    vi.advanceTimersByTime(60_000);

    expect(await verify(rotatedToken)).not.toBeNull();
    expect(calls).toBe(2);
  });

  it("returns null instead of throwing when the JWKS fetch fails", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const verify = createSupabaseJwtVerifier({ jwksUrl: "https://auth.test/jwks", fetchFn });

    const token = await signJwt(keyPair.privateKey, claims());

    expect(await verify(token)).toBeNull();
  });
});
