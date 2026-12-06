import {
  createConversationToken,
  hashConversationToken,
  verifyConversationToken,
} from "@aqui-suena/api/domain/support/conversation/conversation-token";
import { describe, expect, it } from "vitest";

describe("conversation tokens", () => {
  it("creates a 32-byte base64url token", () => {
    const token = createConversationToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/u);
  });

  it("creates a different token every time", () => {
    expect(createConversationToken()).not.toBe(createConversationToken());
  });

  it("hashes a token to stable lowercase SHA-256 hex", async () => {
    const token = "token-value";
    const first = await hashConversationToken(token);
    const second = await hashConversationToken(token);

    expect(first).toMatch(/^[0-9a-f]{64}$/u);
    expect(second).toBe(first);
    expect(first).not.toContain(token);
  });

  it("verifies the matching token and rejects any other", async () => {
    const token = createConversationToken();
    const hash = await hashConversationToken(token);

    await expect(verifyConversationToken(token, hash)).resolves.toBe(true);
    await expect(verifyConversationToken(createConversationToken(), hash)).resolves.toBe(false);
  });

  it("rejects malformed stored hashes instead of comparing them", async () => {
    const token = createConversationToken();

    await expect(verifyConversationToken(token, "")).resolves.toBe(false);
    await expect(verifyConversationToken(token, "not-a-hash")).resolves.toBe(false);
    await expect(verifyConversationToken("", await hashConversationToken(token))).resolves.toBe(
      false,
    );
  });
});
