import {
  createAsyncSupportCredentialStore,
  createSyncSupportCredentialStore,
  SUPPORT_CREDENTIAL_STORAGE_KEY,
  type SupportConversationCredential,
} from "@aqui-suena/ui/support-chat/credential-store";
import { describe, expect, it } from "vitest";

const CREDENTIAL: SupportConversationCredential = {
  id: "conv-1",
  token: "a".repeat(32),
};

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));

  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

describe("support credential store", () => {
  it("saves, loads and clears a sync credential", async () => {
    const storage = memoryStorage();
    const store = createSyncSupportCredentialStore(storage);

    await store.save(CREDENTIAL);
    await expect(store.load()).resolves.toEqual(CREDENTIAL);
    expect(JSON.parse(storage.values.get(SUPPORT_CREDENTIAL_STORAGE_KEY) ?? "{}")).toEqual(
      CREDENTIAL,
    );

    await store.clear();
    await expect(store.load()).resolves.toBeNull();
    expect(storage.values.has(SUPPORT_CREDENTIAL_STORAGE_KEY)).toBe(false);
  });

  it("drops a credential whose expiresAt already passed", async () => {
    let clock = new Date("2026-12-06T12:00:00Z").getTime();
    const storage = memoryStorage();
    const store = createSyncSupportCredentialStore(storage, () => clock);

    await store.save({
      ...CREDENTIAL,
      expiresAt: new Date(clock + 60_000).toISOString(),
    });

    await expect(store.load()).resolves.toMatchObject({ id: CREDENTIAL.id });

    clock += 60_000;

    await expect(store.load()).resolves.toBeNull();
    expect(storage.values.has(SUPPORT_CREDENTIAL_STORAGE_KEY)).toBe(false);
  });

  it("keeps credentials without expiresAt or with an invalid expiresAt", async () => {
    const storage = memoryStorage();
    const store = createSyncSupportCredentialStore(storage);

    await store.save(CREDENTIAL);
    await expect(store.load()).resolves.toEqual(CREDENTIAL);

    storage.setItem(
      SUPPORT_CREDENTIAL_STORAGE_KEY,
      JSON.stringify({ ...CREDENTIAL, expiresAt: "not-a-date" }),
    );

    await expect(store.load()).resolves.toMatchObject({ id: CREDENTIAL.id });
  });

  it("ignores missing storage and malformed credentials", async () => {
    await expect(createSyncSupportCredentialStore(undefined).load()).resolves.toBeNull();

    const storage = memoryStorage({
      [SUPPORT_CREDENTIAL_STORAGE_KEY]: JSON.stringify({ id: "", token: "short" }),
    });

    await expect(createSyncSupportCredentialStore(storage).load()).resolves.toBeNull();
  });

  it("does not throw when the storage denies access", async () => {
    const store = createSyncSupportCredentialStore({
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    });

    await expect(store.load()).resolves.toBeNull();
    await expect(store.save(CREDENTIAL)).resolves.toBeUndefined();
    await expect(store.clear()).resolves.toBeUndefined();
  });

  it("saves, loads and clears an async credential", async () => {
    const storage = memoryStorage();

    const asyncStorage = {
      getItem: async (key: string) => storage.getItem(key),
      setItem: async (key: string, value: string) => storage.setItem(key, value),
      removeItem: async (key: string) => storage.removeItem(key),
    };

    const store = createAsyncSupportCredentialStore(asyncStorage);

    await store.save(CREDENTIAL);
    await expect(store.load()).resolves.toEqual(CREDENTIAL);
    await store.clear();
    await expect(store.load()).resolves.toBeNull();
  });

  it("drops an expired async credential", async () => {
    let clock = new Date("2026-12-06T12:00:00Z").getTime();
    const storage = memoryStorage();

    const asyncStorage = {
      getItem: async (key: string) => storage.getItem(key),
      setItem: async (key: string, value: string) => storage.setItem(key, value),
      removeItem: async (key: string) => storage.removeItem(key),
    };

    const store = createAsyncSupportCredentialStore(asyncStorage, () => clock);

    await store.save({
      ...CREDENTIAL,
      expiresAt: new Date(clock + 60_000).toISOString(),
    });

    clock += 60_000;

    await expect(store.load()).resolves.toBeNull();
    expect(storage.values.has(SUPPORT_CREDENTIAL_STORAGE_KEY)).toBe(false);
  });
});
