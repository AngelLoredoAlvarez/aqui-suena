import { fetchBusinessDraft, saveBusinessDraft } from "@aqui-suena/api/client/business-draft";
import { useAuthSession } from "@aqui-suena/ui/auth";
import {
  type BusinessRegistrationDraft,
  createEmptyBusinessDraft,
  updateBusinessCatalog,
  updateBusinessClassification,
  updateBusinessDetails,
  updateBusinessFlyer,
  updateBusinessPlan,
} from "@aqui-suena/ui/business-registration/draft";
import type {
  BusinessClassificationDraft,
  BusinessDetailsDraft,
  BusinessDraftCatalog,
  BusinessFlyerDraft,
  BusinessPlanDraft,
} from "@aqui-suena/ui/business-registration/types";
import { useCallback, useEffect, useRef, useState } from "react";

export const BUSINESS_DRAFT_SAVE_DELAY_MS = 300;

type CachedDraft = {
  readonly key: string;
  readonly draft: BusinessRegistrationDraft | undefined;
};

let cache: CachedDraft | null = null;
let loadedKey: string | null = null;
let loadPromise: {
  readonly key: string;
  readonly promise: Promise<BusinessRegistrationDraft | undefined>;
} | null = null;
let pendingSave: { readonly key: string; readonly draft: BusinessRegistrationDraft } | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveQueue: Promise<void> = Promise.resolve();

function loadDraftFor(key: string): Promise<BusinessRegistrationDraft | undefined> {
  if (loadedKey === key && cache?.key === key) {
    return Promise.resolve(cache.draft);
  }

  if (loadPromise?.key === key) {
    return loadPromise.promise;
  }

  const promise = fetchBusinessDraft()
    .then((stored) => {
      const next =
        stored === null
          ? undefined
          : {
              classification: stored.classification,
              details: stored.details,
              plan: stored.plan,
              flyer: stored.flyer,
              catalog: stored.catalog,
            };

      cache = { key, draft: next };
      loadedKey = key;

      return next;
    })
    .catch(() => {
      cache = { key, draft: undefined };
      loadedKey = key;

      return undefined;
    })
    .finally(() => {
      if (loadPromise?.key === key) {
        loadPromise = null;
      }
    });

  loadPromise = { key, promise };

  return promise;
}

function enqueueSave(entry: {
  readonly key: string;
  readonly draft: BusinessRegistrationDraft;
}): void {
  saveQueue = saveQueue
    .catch(() => {})
    .then(async () => {
      try {
        await saveBusinessDraft({
          classification: entry.draft.classification,
          details: entry.draft.details,
          plan: entry.draft.plan,
          flyer: entry.draft.flyer,
          catalog: entry.draft.catalog,
        });
      } catch {}
    });
}

function flushPendingSave(): void {
  const entry = pendingSave;

  pendingSave = null;

  if (entry !== null) {
    enqueueSave(entry);
  }
}

export function resetBusinessRegistrationDraftCacheForTests(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }

  cache = null;
  loadedKey = null;
  loadPromise = null;
  pendingSave = null;
  saveQueue = Promise.resolve();
}

export function useBusinessRegistrationDraft() {
  const { status, user } = useAuthSession();

  const sessionKey = status === "authenticated" ? `account:${user?.id ?? "session"}` : null;

  const hasCached = sessionKey !== null && loadedKey === sessionKey && cache?.key === sessionKey;

  const [draft, setDraft] = useState<BusinessRegistrationDraft | undefined>(() =>
    hasCached ? cache?.draft : undefined,
  );

  const [ready, setReady] = useState(
    () => status !== "loading" && (sessionKey === null || hasCached),
  );

  const draftRef = useRef<BusinessRegistrationDraft | undefined>(
    hasCached ? cache?.draft : undefined,
  );

  const keyRef = useRef<string | null>(sessionKey);
  keyRef.current = sessionKey;

  useEffect(() => {
    let active = true;

    if (status === "loading") {
      setReady(false);
      return;
    }

    if (sessionKey === null) {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }

      pendingSave = null;
      cache = null;
      loadedKey = null;
      draftRef.current = undefined;
      setDraft(undefined);
      setReady(true);

      return;
    }

    if (loadedKey === sessionKey && cache?.key === sessionKey) {
      draftRef.current = cache.draft;
      setDraft(cache.draft);
      setReady(true);

      return;
    }

    setReady(false);
    void loadDraftFor(sessionKey).then((next) => {
      if (!active) return;

      draftRef.current = next;
      setDraft(next);
      setReady(true);
    });

    return () => {
      active = false;
    };
  }, [status, sessionKey]);

  useEffect(
    () => () => {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }

      flushPendingSave();
    },
    [],
  );

  const commit = useCallback((next: BusinessRegistrationDraft) => {
    draftRef.current = next;
    setDraft(next);

    const key = keyRef.current;

    if (key === null) {
      return;
    }

    cache = { key, draft: next };
    pendingSave = { key, draft: next };

    if (saveTimer !== null) {
      clearTimeout(saveTimer);
    }

    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushPendingSave();
    }, BUSINESS_DRAFT_SAVE_DELAY_MS);
  }, []);

  const updateClassification = useCallback(
    (patch: Partial<BusinessClassificationDraft>) => {
      commit(updateBusinessClassification(draftRef.current ?? createEmptyBusinessDraft(), patch));
    },
    [commit],
  );

  const updateDetails = useCallback(
    (patch: Partial<BusinessDetailsDraft>) => {
      commit(updateBusinessDetails(draftRef.current ?? createEmptyBusinessDraft(), patch));
    },
    [commit],
  );

  const updatePlan = useCallback(
    (patch: Partial<BusinessPlanDraft>) => {
      commit(updateBusinessPlan(draftRef.current ?? createEmptyBusinessDraft(), patch));
    },
    [commit],
  );

  const updateFlyer = useCallback(
    (patch: Partial<BusinessFlyerDraft>) => {
      commit(updateBusinessFlyer(draftRef.current ?? createEmptyBusinessDraft(), patch));
    },
    [commit],
  );

  const updateCatalog = useCallback(
    (patch: Partial<BusinessDraftCatalog>) => {
      commit(updateBusinessCatalog(draftRef.current ?? createEmptyBusinessDraft(), patch));
    },
    [commit],
  );

  return {
    ready,
    draft,
    updateClassification,
    updateDetails,
    updatePlan,
    updateFlyer,
    updateCatalog,
  };
}
