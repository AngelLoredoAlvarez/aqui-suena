export const SUPPORT_CREDENTIAL_STORAGE_KEY = "aqui-suena.support-conversation.v1";

export type SupportConversationCredential = {
  readonly id: string;
  readonly token: string;
  readonly expiresAt?: string;
};

export type SupportCredentialStore = {
  load(): Promise<SupportConversationCredential | null>;
  save(credential: SupportConversationCredential): Promise<void>;
  clear(): Promise<void>;
};

type SyncStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};

type AsyncStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

function parseCredential(raw: string | null): SupportConversationCredential | null {
  if (raw === null || raw.length === 0) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);

    if (typeof value !== "object" || value === null) {
      return null;
    }

    const candidate = value as { id?: unknown; token?: unknown; expiresAt?: unknown };

    if (
      typeof candidate.id !== "string" ||
      candidate.id.length === 0 ||
      typeof candidate.token !== "string" ||
      candidate.token.length < 16
    ) {
      return null;
    }

    return {
      id: candidate.id,
      token: candidate.token,
      ...(typeof candidate.expiresAt === "string" ? { expiresAt: candidate.expiresAt } : {}),
    };
  } catch {
    return null;
  }
}

function isExpired(credential: SupportConversationCredential, now: number): boolean {
  if (credential.expiresAt === undefined) {
    return false;
  }

  const timestamp = Date.parse(credential.expiresAt);

  return Number.isFinite(timestamp) && timestamp <= now;
}

function clearSync(storage: SyncStorage | undefined): void {
  if (storage?.removeItem !== undefined) {
    storage.removeItem(SUPPORT_CREDENTIAL_STORAGE_KEY);

    return;
  }

  storage?.setItem(SUPPORT_CREDENTIAL_STORAGE_KEY, "");
}

export function createSyncSupportCredentialStore(
  storage: SyncStorage | undefined,
  now: () => number = Date.now,
): SupportCredentialStore {
  return {
    async load() {
      try {
        const credential = parseCredential(
          storage?.getItem(SUPPORT_CREDENTIAL_STORAGE_KEY) ?? null,
        );

        if (credential === null) {
          return null;
        }

        if (!isExpired(credential, now())) {
          return credential;
        }

        clearSync(storage);

        return null;
      } catch {
        return null;
      }
    },
    async save(credential) {
      try {
        storage?.setItem(SUPPORT_CREDENTIAL_STORAGE_KEY, JSON.stringify(credential));
      } catch {
        // Persistence is best-effort: a denied store must never break the chat.
      }
    },
    async clear() {
      try {
        clearSync(storage);
      } catch {
        // Same as save: clearing is best-effort.
      }
    },
  };
}

export function createAsyncSupportCredentialStore(
  storage: AsyncStorage | undefined,
  now: () => number = Date.now,
): SupportCredentialStore {
  return {
    async load() {
      try {
        const credential = parseCredential(
          (await storage?.getItem(SUPPORT_CREDENTIAL_STORAGE_KEY)) ?? null,
        );

        if (credential === null) {
          return null;
        }

        if (!isExpired(credential, now())) {
          return credential;
        }

        await storage?.removeItem(SUPPORT_CREDENTIAL_STORAGE_KEY);

        return null;
      } catch {
        return null;
      }
    },
    async save(credential) {
      try {
        await storage?.setItem(SUPPORT_CREDENTIAL_STORAGE_KEY, JSON.stringify(credential));
      } catch {
        // Persistence is best-effort: a denied store must never break the chat.
      }
    },
    async clear() {
      try {
        await storage?.removeItem(SUPPORT_CREDENTIAL_STORAGE_KEY);
      } catch {
        // Same as save: clearing is best-effort.
      }
    },
  };
}
