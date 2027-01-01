import { supportCredentialStore } from "@aqui-suena/mobile/lib/support-credentials";
import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
}));

vi.mock("@react-native-async-storage/async-storage", () => ({ default: storage }));

beforeEach(() => {
  storage.getItem.mockReset().mockResolvedValue(null);
  storage.setItem.mockReset().mockResolvedValue(undefined);
  storage.removeItem.mockReset().mockResolvedValue(undefined);
});

describe("supportCredentialStore", () => {
  it("saves the credential through AsyncStorage and loads it back", async () => {
    const credential = { id: "conv-1", token: "token-1234567890123456" };
    storage.getItem.mockResolvedValue(JSON.stringify(credential));

    await supportCredentialStore.save(credential);

    expect(storage.setItem).toHaveBeenCalledWith(
      "aqui-suena.support-conversation.v1",
      JSON.stringify(credential),
    );
    await expect(supportCredentialStore.load()).resolves.toEqual(credential);
  });

  it("clears the stored credential", async () => {
    await supportCredentialStore.clear();

    expect(storage.removeItem).toHaveBeenCalledWith("aqui-suena.support-conversation.v1");
  });

  it("returns null when storage fails", async () => {
    storage.getItem.mockRejectedValue(new Error("denied"));

    await expect(supportCredentialStore.load()).resolves.toBeNull();
  });
});
