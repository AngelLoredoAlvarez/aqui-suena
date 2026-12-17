export type StandardWebhookHeaders = {
  readonly id: string | undefined;
  readonly timestamp: string | undefined;
  readonly signature: string | undefined;
};

export type VerifyStandardWebhookOptions = {
  readonly rawBody: string;
  readonly headers: StandardWebhookHeaders;
  readonly secret: string;
  readonly now?: () => Date;
  readonly toleranceSeconds?: number;
};

const DEFAULT_TOLERANCE_SECONDS = 5 * 60;
const SECRET_PREFIX = "v1,whsec_";

function decodeBase64(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
  } catch {
    return null;
  }
}

function parseSecrets(secret: string): Uint8Array[] {
  const secrets: Uint8Array[] = [];

  for (const part of secret.split("|")) {
    const trimmed = part.trim();

    if (trimmed.length === 0) {
      continue;
    }

    const raw = trimmed.startsWith(SECRET_PREFIX) ? trimmed.slice(SECRET_PREFIX.length) : trimmed;
    const decoded = decodeBase64(raw);

    if (decoded !== null && decoded.length > 0) {
      secrets.push(decoded);
    }
  }

  return secrets;
}

function parseSignatures(signature: string): Uint8Array[] {
  const signatures: Uint8Array[] = [];

  for (const part of signature.trim().split(/\s+/)) {
    if (!part.startsWith("v1,")) {
      continue;
    }

    const decoded = decodeBase64(part.slice(3));

    if (decoded !== null) {
      signatures.push(decoded);
    }
  }

  return signatures;
}

function timingSafeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let difference = 0;

  for (let index = 0; index < left.length; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }

  return difference === 0;
}

async function sign(secret: Uint8Array, payload: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    secret as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  return new Uint8Array(await crypto.subtle.sign("HMAC", key, payload as BufferSource));
}

export async function verifyStandardWebhook(
  options: VerifyStandardWebhookOptions,
): Promise<boolean> {
  const { id, timestamp, signature } = options.headers;

  if (
    id === undefined ||
    id.length === 0 ||
    timestamp === undefined ||
    timestamp.length === 0 ||
    signature === undefined ||
    signature.length === 0
  ) {
    return false;
  }

  const parsedTimestamp = Number(timestamp);

  if (!Number.isSafeInteger(parsedTimestamp)) {
    return false;
  }

  const nowSeconds = Math.floor((options.now?.() ?? new Date()).getTime() / 1000);
  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;

  if (Math.abs(nowSeconds - parsedTimestamp) > tolerance) {
    return false;
  }

  const secrets = parseSecrets(options.secret);
  const candidates = parseSignatures(signature);

  if (secrets.length === 0 || candidates.length === 0) {
    return false;
  }

  const payload = new TextEncoder().encode(`${id}.${timestamp}.${options.rawBody}`);

  for (const secret of secrets) {
    const expected = await sign(secret, payload);

    for (const candidate of candidates) {
      if (timingSafeEqual(expected, candidate)) {
        return true;
      }
    }
  }

  return false;
}
