import { createHmac, randomBytes } from "node:crypto";
import { verifyStandardWebhook } from "@aqui-suena/api/infrastructure/email/standard-webhooks";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-16T12:00:00Z");
const SECRET_BYTES = randomBytes(32);
const SECRET = `v1,whsec_${SECRET_BYTES.toString("base64")}`;
const WEBHOOK_ID = "msg_123";
const TIMESTAMP = String(Math.floor(NOW.getTime() / 1000));
const BODY = JSON.stringify({ hello: "world" });

function sign(body: string, id = WEBHOOK_ID, timestamp = TIMESTAMP): string {
  return `v1,${createHmac("sha256", SECRET_BYTES)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64")}`;
}

function headers(overrides: Partial<{ id: string; timestamp: string; signature: string }> = {}) {
  return {
    id: WEBHOOK_ID,
    timestamp: TIMESTAMP,
    signature: sign(BODY),
    ...overrides,
  };
}

describe("verifyStandardWebhook", () => {
  it("accepts a valid v1 signature", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers(),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(true);
  });

  it("accepts a raw base64 secret without the v1,whsec_ prefix", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers(),
        secret: SECRET_BYTES.toString("base64"),
        now: () => NOW,
      }),
    ).resolves.toBe(true);
  });

  it("accepts any matching signature in a space-separated header", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({
          signature: `v1,${Buffer.from("wrong").toString("base64")} ${sign(BODY)}`,
        }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(true);
  });

  it("rejects missing headers", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ id: "" }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ timestamp: "" }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ signature: "" }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);
  });

  it("rejects a tampered body or wrong signature", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: `${BODY} `,
        headers: headers(),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ signature: "v1,invalid" }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);
  });

  it("rejects timestamps outside the allowed tolerance", async () => {
    const stale = String(Math.floor(NOW.getTime() / 1000) - 301);
    const future = String(Math.floor(NOW.getTime() / 1000) + 301);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ timestamp: stale, signature: sign(BODY, WEBHOOK_ID, stale) }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ timestamp: future, signature: sign(BODY, WEBHOOK_ID, future) }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ timestamp: "not-a-number" }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);
  });

  it("rejects malformed secrets and non-v1 signatures", async () => {
    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers(),
        secret: "v1,whsec_!!!",
        now: () => NOW,
      }),
    ).resolves.toBe(false);

    await expect(
      verifyStandardWebhook({
        rawBody: BODY,
        headers: headers({ signature: sign(BODY).replace("v1,", "v0,") }),
        secret: SECRET,
        now: () => NOW,
      }),
    ).resolves.toBe(false);
  });
});
