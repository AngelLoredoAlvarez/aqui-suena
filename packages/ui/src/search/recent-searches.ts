import { ALL_SUBCATEGORIES, BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import type { Dictionary } from "@aqui-suena/ui/i18n/locales";

export const RECENT_SEARCHES_STORAGE_KEY = "aqui-suena.recent-searches";

export const RECENT_SEARCH_LIMIT = 5;

// The shared component never touches a platform global: web passes
// localStorage and native passes AsyncStorage, like the locale store.
export type RecentSearchStore = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
};

export type RecentSearchKind = "name" | "category";

// `kind` is recorded when the search runs so the badge survives a language
// change; legacy string entries keep it undefined and derive it on render.
export type RecentSearch = {
  term: string;
  kind?: RecentSearchKind;
};

const CATEGORY_LABEL_KEYS: readonly string[] = [...BUSINESS_CATEGORY_ORDER, ...ALL_SUBCATEGORIES];

export function normalizeSearchTerm(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function foldSearchTerm(value: string): string {
  return normalizeSearchTerm(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-MX");
}

export function isRecentSearchKind(value: unknown): value is RecentSearchKind {
  return value === "name" || value === "category";
}

function uniqueEntries(entries: readonly RecentSearch[]): RecentSearch[] {
  const byTerm = new Map<string, RecentSearch>();

  for (const entry of entries) {
    const term = normalizeSearchTerm(entry.term);

    if (term.length === 0) continue;

    const folded = foldSearchTerm(term);
    const existing = byTerm.get(folded);

    if (existing !== undefined) {
      if (existing.kind === undefined && entry.kind !== undefined) {
        existing.kind = entry.kind;
      }

      continue;
    }

    if (byTerm.size >= RECENT_SEARCH_LIMIT) continue;

    byTerm.set(folded, entry.kind === undefined ? { term } : { term, kind: entry.kind });
  }

  return [...byTerm.values()];
}

export function parseRecentSearches(raw: string | null): RecentSearch[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");

    if (!Array.isArray(parsed)) return [];

    const entries: RecentSearch[] = [];

    for (const item of parsed) {
      if (typeof item === "string") {
        entries.push({ term: item });
        continue;
      }

      if (item === null || typeof item !== "object") continue;

      const record = item as { term?: unknown; kind?: unknown };

      if (typeof record.term !== "string") continue;

      entries.push(
        isRecentSearchKind(record.kind)
          ? { term: record.term, kind: record.kind }
          : { term: record.term },
      );
    }

    return uniqueEntries(entries);
  } catch {
    return [];
  }
}

export function addRecentSearch(
  entries: readonly RecentSearch[],
  term: string,
  kind?: RecentSearchKind,
): RecentSearch[] {
  const normalized = normalizeSearchTerm(term);

  if (normalized.length === 0) return uniqueEntries(entries);

  const folded = foldSearchTerm(normalized);
  const storedKind = entries.find((entry) => foldSearchTerm(entry.term) === folded)?.kind;
  const frozenKind = storedKind ?? kind;
  const kept = entries.filter((entry) => {
    const entryFolded = foldSearchTerm(entry.term);

    return entryFolded.length > 0 && entryFolded !== folded && !folded.startsWith(entryFolded);
  });

  return uniqueEntries([
    frozenKind === undefined ? { term: normalized } : { term: normalized, kind: frozenKind },
    ...kept,
  ]);
}

export function mergeRecentSearches(
  primary: readonly RecentSearch[],
  fallback: readonly RecentSearch[],
): RecentSearch[] {
  return uniqueEntries([...primary, ...fallback]);
}

export function recentSearchKind(
  term: string,
  dictionary: Pick<Dictionary, "category">,
): RecentSearchKind {
  const folded = foldSearchTerm(term);

  if (folded.length === 0) return "name";

  const categoryMatch = CATEGORY_LABEL_KEYS.some(
    (key) => foldSearchTerm(dictionary.category(key)) === folded,
  );

  return categoryMatch ? "category" : "name";
}

export async function loadRecentSearches(store?: RecentSearchStore): Promise<RecentSearch[]> {
  try {
    const raw = store === undefined ? null : await store.getItem(RECENT_SEARCHES_STORAGE_KEY);

    return parseRecentSearches(raw);
  } catch {
    return [];
  }
}

export async function saveRecentSearches(
  store: RecentSearchStore | undefined,
  entries: readonly RecentSearch[],
): Promise<void> {
  try {
    await store?.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(uniqueEntries(entries)));
  } catch {
    // Persistence is best-effort: a denied store must never break search.
  }
}
