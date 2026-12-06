const TOKEN_BYTES = 32;
const HASH_PATTERN = /^[0-9a-f]{64}$/u;

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}

export function createConversationToken(): string {
  const bytes = new Uint8Array(TOKEN_BYTES);

  crypto.getRandomValues(bytes);

  return toBase64Url(bytes);
}

export async function hashConversationToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Constant-time comparison: no early return on the first mismatched character.
export async function verifyConversationToken(token: string, storedHash: string): Promise<boolean> {
  if (token.length === 0 || !HASH_PATTERN.test(storedHash)) {
    return false;
  }

  const actual = await hashConversationToken(token);

  if (actual.length !== storedHash.length) {
    return false;
  }

  let mismatch = 0;

  for (let index = 0; index < actual.length; index += 1) {
    mismatch |= actual.charCodeAt(index) ^ storedHash.charCodeAt(index);
  }

  return mismatch === 0;
}
