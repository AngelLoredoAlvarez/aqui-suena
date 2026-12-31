// @vitest-environment jsdom

import {
  resetBusinessRegistrationDraftCacheForTests,
  useBusinessRegistrationDraft,
} from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "unauthenticated",
  user: undefined as { readonly id: string } | undefined,
}));

const api = vi.hoisted(() => ({
  fetchBusinessDraft: vi.fn(),
  saveBusinessDraft: vi.fn(),
}));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/api/client/business-draft", () => api);

const STORED_DRAFT = {
  classification: {
    category: "trades" as const,
    subcategory: "electrician" as const,
    categoryOther: null,
    subcategoryOther: null,
  },
  details: {
    name: "Casa Rosa",
    phone: "4871078749",
    phoneCountry: "MX",
    whatsapp: "",
    whatsappCountry: "MX",
    address: "Calle Hidalgo 214",
    weeklyHours: [],
    specialHours: [],
    delivery: true,
    deliveryPricing: "free",
    deliveryConditions: [],
    deliveryConditionOther: "",
    offersEmergency24h: false,
    offers24hService: false,
    ownsMedia: true,
  },
  plan: {
    planId: "trades" as const,
    billingPeriod: "monthly" as const,
  },
  flyer: {
    ownsMedia: true,
  },
  catalog: {
    products: [],
    services: [],
    workEntries: [],
    workPhotos: { ownsMedia: false },
  },
  updatedAt: "2026-12-29T12:00:00.000Z",
};

beforeEach(() => {
  resetBusinessRegistrationDraftCacheForTests();
  session.status = "authenticated";
  session.user = undefined;
  api.fetchBusinessDraft.mockReset().mockResolvedValue(null);
  api.saveBusinessDraft.mockReset().mockResolvedValue(STORED_DRAFT);
});

afterEach(() => {
  cleanup();
});

describe("useBusinessRegistrationDraft", () => {
  it("waits while the session is loading without fetching", () => {
    session.status = "loading";
    const { result } = renderHook(() => useBusinessRegistrationDraft());

    expect(result.current.ready).toBe(false);
    expect(result.current.draft).toBeUndefined();
    expect(api.fetchBusinessDraft).not.toHaveBeenCalled();
  });

  it("loads the account draft from the API", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(STORED_DRAFT);
    const { result } = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.draft).toEqual({
      classification: STORED_DRAFT.classification,
      details: STORED_DRAFT.details,
      plan: STORED_DRAFT.plan,
      flyer: STORED_DRAFT.flyer,
      catalog: STORED_DRAFT.catalog,
    });
  });

  it("reuses the loaded draft across remounts so route changes do not flash empty", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(STORED_DRAFT);
    const first = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(first.result.current.ready).toBe(true));
    first.unmount();

    const second = renderHook(() => useBusinessRegistrationDraft());

    expect(second.result.current.ready).toBe(true);
    expect(second.result.current.draft).toEqual({
      classification: STORED_DRAFT.classification,
      details: STORED_DRAFT.details,
      plan: STORED_DRAFT.plan,
      flyer: STORED_DRAFT.flyer,
      catalog: STORED_DRAFT.catalog,
    });
    expect(api.fetchBusinessDraft).toHaveBeenCalledTimes(1);
  });

  it("reloads the draft when the authenticated account changes", async () => {
    api.fetchBusinessDraft.mockResolvedValueOnce(STORED_DRAFT).mockResolvedValueOnce(null);
    session.user = { id: "user-1" };
    const { result, rerender } = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(result.current.ready).toBe(true));

    session.user = { id: "user-2" };
    rerender();

    await waitFor(() => expect(api.fetchBusinessDraft).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.draft).toBeUndefined());
  });

  it("becomes ready with an empty draft when the account has none", async () => {
    const { result } = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.draft).toBeUndefined();
  });

  it("does not block the form when loading fails", async () => {
    api.fetchBusinessDraft.mockRejectedValueOnce(new Error("network"));
    const { result } = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.draft).toBeUndefined();
  });

  it("debounces and queues the latest draft snapshot", async () => {
    const { result } = renderHook(() => useBusinessRegistrationDraft());
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => {
      result.current.updateClassification({ category: "food", categoryOther: "Librería" });
      result.current.updateClassification({ category: "food", categoryOther: "Librería Norte" });
      result.current.updateDetails({ name: "Librería Norte" });
      result.current.updatePlan({ planId: "commerce", billingPeriod: "monthly" });
      result.current.updateFlyer({ ownsMedia: true });
      result.current.updateCatalog({
        products: [
          {
            id: "product-1",
            name: "Cuernito",
            priceCents: 4000,
            description: "",
            ingredients: [],
            allergens: [],
            partCode: "",
            brand: "",
            condition: null,
            warranty: "",
            compatibility: [],
            ownsMedia: true,
          },
        ],
      });
    });

    expect(result.current.draft?.details.name).toBe("Librería Norte");
    expect(result.current.draft?.plan).toEqual({
      planId: "commerce",
      billingPeriod: "monthly",
    });
    expect(result.current.draft?.flyer).toEqual({ ownsMedia: true });
    expect(result.current.draft?.catalog.products[0]?.name).toBe("Cuernito");
    expect(api.saveBusinessDraft).not.toHaveBeenCalled();

    await waitFor(() => expect(api.saveBusinessDraft).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
    expect(api.saveBusinessDraft).toHaveBeenCalledWith({
      classification: {
        category: "food",
        subcategory: null,
        categoryOther: null,
        subcategoryOther: null,
      },
      details: {
        name: "Librería Norte",
        phone: "",
        phoneCountry: "MX",
        whatsapp: "",
        whatsappCountry: "MX",
        address: "",
        weeklyHours: [],
        specialHours: [],
        delivery: false,
        deliveryPricing: "free",
        deliveryConditions: [],
        deliveryConditionOther: "",
        offersEmergency24h: false,
        offers24hService: false,
        ownsMedia: false,
      },
      plan: {
        planId: "commerce",
        billingPeriod: "monthly",
      },
      flyer: {
        ownsMedia: true,
      },
      catalog: {
        products: [
          {
            id: "product-1",
            name: "Cuernito",
            priceCents: 4000,
            description: "",
            ingredients: [],
            allergens: [],
            partCode: "",
            brand: "",
            condition: null,
            warranty: "",
            compatibility: [],
            ownsMedia: true,
          },
        ],
        services: [],
        workEntries: [],
        workPhotos: { ownsMedia: false },
      },
    });
  });

  it("flushes a pending save on unmount", async () => {
    const { result, unmount } = renderHook(() => useBusinessRegistrationDraft());
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => {
      result.current.updateDetails({ name: "Casa Rosa" });
    });
    unmount();

    await waitFor(() => expect(api.saveBusinessDraft).toHaveBeenCalledTimes(1));
  });

  it("swallows save errors without breaking later saves", async () => {
    api.saveBusinessDraft.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useBusinessRegistrationDraft());
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => {
      result.current.updateDetails({ name: "Casa Rosa" });
    });
    await waitFor(() => expect(api.saveBusinessDraft).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });

    act(() => {
      result.current.updateDetails({ address: "Calle Hidalgo 214" });
    });
    await waitFor(() => expect(api.saveBusinessDraft).toHaveBeenCalledTimes(2), {
      timeout: 2000,
    });
  });

  it("does not save when there is no authenticated session", async () => {
    session.status = "unauthenticated";
    const { result } = renderHook(() => useBusinessRegistrationDraft());

    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => {
      result.current.updateDetails({ name: "Casa Rosa" });
    });

    expect(api.fetchBusinessDraft).not.toHaveBeenCalled();
    expect(api.saveBusinessDraft).not.toHaveBeenCalled();
  });
});
