import {
  addRecentSearch,
  loadRecentSearches,
  mergeRecentSearches,
  type RecentSearch,
  type RecentSearchKind,
  type RecentSearchStore,
  saveRecentSearches,
} from "@aqui-suena/ui/search/recent-searches";
import { useCallback, useEffect, useRef, useState } from "react";

export function useRecentSearches(store?: RecentSearchStore) {
  const [recent, setRecent] = useState<readonly RecentSearch[]>([]);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;

    void loadRecentSearches(store).then((stored) => {
      if (!active) return;

      hydrated.current = true;
      setRecent((current) => mergeRecentSearches(current, stored));
    });

    return () => {
      active = false;
    };
  }, [store]);

  useEffect(() => {
    if (!hydrated.current) return;

    void saveRecentSearches(store, recent);
  }, [recent, store]);

  const remember = useCallback((term: string, kind?: RecentSearchKind) => {
    setRecent((current) => addRecentSearch(current, term, kind));
  }, []);

  return { recent, remember };
}
