// Cap the buffered body so an oversized POST is rejected before reading it.
export const MAX_WEBHOOK_BODY_BYTES = 1_000_000;

export function isWebhookBodyTooLarge(contentLength: string | null | undefined): boolean {
  if (contentLength === null || contentLength === undefined || contentLength === "") {
    return false;
  }

  const parsed = Number(contentLength);

  return Number.isFinite(parsed) && parsed > MAX_WEBHOOK_BODY_BYTES;
}
