export const EGRESS_TIMEOUT_MS = 10_000;

export function egressSignal(timeoutMs: number = EGRESS_TIMEOUT_MS): AbortSignal {
  return AbortSignal.timeout(timeoutMs);
}
