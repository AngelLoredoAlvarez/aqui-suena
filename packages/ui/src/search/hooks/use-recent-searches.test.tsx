// @vitest-environment jsdom

import { useRecentSearches } from "@aqui-suena/ui/search/hooks/use-recent-searches";
import {
  RECENT_SEARCHES_STORAGE_KEY,
  type RecentSearchStore,
} from "@aqui-suena/ui/search/recent-searches";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

function store(initial: string | null = null): RecentSearchStore & {
  readonly entries: Map<string, string>;
  readonly writes: string[];
} {
  const entries = new Map<string, string>();
  const writes: string[] = [];

  if (initial !== null) {
    entries.set(RECENT_SEARCHES_STORAGE_KEY, initial);
  }

  return {
    entries,
    writes,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      writes.push(value);
      entries.set(key, value);
    },
  };
}

describe("useRecentSearches", () => {
  it("hydrates the stored searches on mount", async () => {
    const memory = store(JSON.stringify([{ term: "tacos", kind: "name" }]));

    const { result } = renderHook(() => useRecentSearches(memory));

    await waitFor(() => expect(result.current.recent).toEqual([{ term: "tacos", kind: "name" }]));
  });

  it("starts empty without a store", async () => {
    const { result } = renderHook(() => useRecentSearches());

    await waitFor(() => expect(result.current.recent).toEqual([]));
  });

  it("remembers a search and persists it after hydration", async () => {
    const memory = store();
    const { result } = renderHook(() => useRecentSearches(memory));

    await waitFor(() => expect(memory.writes).toHaveLength(1));

    act(() => {
      result.current.remember("postres de chocolate", "name");
    });

    await waitFor(() =>
      expect(result.current.recent).toEqual([{ term: "postres de chocolate", kind: "name" }]),
    );
    await waitFor(() =>
      expect(memory.writes.at(-1)).toBe(
        JSON.stringify([{ term: "postres de chocolate", kind: "name" }]),
      ),
    );
  });

  it("ignores a stored load that resolves after unmount", async () => {
    let resolveLoad: ((value: string | null) => void) | null = null;
    const deferred: RecentSearchStore = {
      getItem: () =>
        new Promise<string | null>((resolve) => {
          resolveLoad = resolve;
        }),
      setItem: vi.fn(),
    };

    const { unmount } = renderHook(() => useRecentSearches(deferred));

    unmount();
    await act(async () => {
      resolveLoad?.(JSON.stringify([{ term: "tacos" }]));
      await Promise.resolve();
    });

    expect(deferred.setItem).not.toHaveBeenCalled();
  });
});
