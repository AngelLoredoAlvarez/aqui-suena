import {
  type AsyncLocaleStore,
  detectNativeLocale,
  detectWebLocale,
  LOCALE_STORAGE_KEY,
  type LocaleStore,
  loadPersistedLocale,
  loadPersistedLocaleAsync,
  savePersistedLocale,
  savePersistedLocaleAsync,
} from "@aqui-suena/ui/i18n/locale-storage";
import { afterEach, describe, expect, it, vi } from "vitest";

function memoryStore(initial: string | null = null): LocaleStore & {
  readonly entries: Map<string, string>;
} {
  const entries = new Map<string, string>();

  if (initial !== null) {
    entries.set(LOCALE_STORAGE_KEY, initial);
  }

  return {
    entries,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("detectWebLocale", () => {
  it("resolves an explicit language tag", () => {
    expect(detectWebLocale("es-MX")).toBe("es");
    expect(detectWebLocale("en-US")).toBe("en");
  });

  it("falls back to the browser language", () => {
    vi.stubGlobal("navigator", { language: "en-GB" });

    expect(detectWebLocale()).toBe("en");
  });

  it("uses the default locale when no browser global exists", () => {
    vi.stubGlobal("navigator", undefined);

    expect(detectWebLocale()).toBe("es");
  });
});

describe("detectNativeLocale", () => {
  it("resolves the device language tag", () => {
    expect(detectNativeLocale("en-US")).toBe("en");
    expect(detectNativeLocale("es-AR")).toBe("es");
    expect(detectNativeLocale(undefined)).toBe("es");
  });
});

describe("loadPersistedLocale", () => {
  it("reads a stored locale", () => {
    expect(loadPersistedLocale(memoryStore("en"))).toBe("en");
    expect(loadPersistedLocale(memoryStore("es"))).toBe("es");
  });

  it("ignores unknown, missing or unreadable values", () => {
    expect(loadPersistedLocale(memoryStore("fr"))).toBeUndefined();
    expect(loadPersistedLocale(memoryStore())).toBeUndefined();
    expect(loadPersistedLocale(undefined)).toBeUndefined();
    expect(
      loadPersistedLocale({
        getItem: () => {
          throw new Error("denied");
        },
        setItem: () => {},
      }),
    ).toBeUndefined();
  });
});

describe("savePersistedLocale", () => {
  it("writes the locale under the shared key", () => {
    const store = memoryStore();

    savePersistedLocale(store, "en");

    expect(store.entries.get(LOCALE_STORAGE_KEY)).toBe("en");
  });

  it("never throws when persistence is unavailable or denied", () => {
    expect(() => savePersistedLocale(undefined, "en")).not.toThrow();
    expect(() =>
      savePersistedLocale(
        {
          getItem: () => null,
          setItem: () => {
            throw new Error("denied");
          },
        },
        "en",
      ),
    ).not.toThrow();
  });
});

describe("async persistence", () => {
  function asyncStore(initial: string | null = null): AsyncLocaleStore & {
    readonly entries: Map<string, string>;
  } {
    const entries = new Map<string, string>();

    if (initial !== null) {
      entries.set(LOCALE_STORAGE_KEY, initial);
    }

    return {
      entries,
      getItem: async (key) => entries.get(key) ?? null,
      setItem: async (key, value) => {
        entries.set(key, value);
      },
    };
  }

  it("loads a stored locale", async () => {
    await expect(loadPersistedLocaleAsync(asyncStore("en"))).resolves.toBe("en");
    await expect(loadPersistedLocaleAsync(asyncStore("fr"))).resolves.toBeUndefined();
    await expect(loadPersistedLocaleAsync(undefined)).resolves.toBeUndefined();
  });

  it("returns undefined when the store rejects", async () => {
    await expect(
      loadPersistedLocaleAsync({
        getItem: async () => {
          throw new Error("denied");
        },
        setItem: async () => {},
      }),
    ).resolves.toBeUndefined();
  });

  it("saves a locale and swallows store failures", async () => {
    const store = asyncStore();

    await savePersistedLocaleAsync(store, "es");
    expect(store.entries.get(LOCALE_STORAGE_KEY)).toBe("es");

    await expect(savePersistedLocaleAsync(undefined, "es")).resolves.toBeUndefined();
    await expect(
      savePersistedLocaleAsync(
        {
          getItem: async () => null,
          setItem: async () => {
            throw new Error("denied");
          },
        },
        "es",
      ),
    ).resolves.toBeUndefined();
  });
});
