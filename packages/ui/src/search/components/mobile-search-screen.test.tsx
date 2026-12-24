// @vitest-environment jsdom

import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import type { BusinessSearchItem } from "@aqui-suena/api/client";
import { MobileSearchScreen } from "@aqui-suena/ui/search/components/mobile-search-screen";
import type { RecentSearch, RecentSearchStore } from "@aqui-suena/ui/search/recent-searches";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const searchHook = vi.hoisted(() => ({ useBusinessSearch: vi.fn() }));

vi.mock("@aqui-suena/ui/player-landing/components/persistent-player", () => ({
  PersistentPlayer: () => <div data-testid="persistent-player" />,
}));

vi.mock("@aqui-suena/ui/search/hooks/use-business-search", () => ({
  useBusinessSearch: searchHook.useBusinessSearch,
}));

vi.mock("@aqui-suena/ui/search/hooks/use-debounced-value", () => ({
  useDebouncedValue: (value: string) => value,
}));

const RESULT: BusinessSearchItem = {
  id: "s-1",
  name: "Casa Rosa",
  category: "food",
  subcategory: null,
  categoryOther: null,
  subcategoryOther: null,
  delivery: true,
  plan: "commerce",
  isOpen: true,
  phone: null,
  address: null,
  logoUrl: null,
  match: "name",
  product: null,
};

function fakeStore(initial: readonly (string | RecentSearch)[] = []) {
  let value = initial.length > 0 ? JSON.stringify(initial) : null;

  return {
    getItem: vi.fn(async () => value),
    setItem: vi.fn(async (_key: string, next: string) => {
      value = next;
    }),
    read: () => value,
  };
}

function renderScreen({ store }: { store?: RecentSearchStore } = {}) {
  return renderWithProviders(<MobileSearchScreen recentSearchStore={store} />, {
    locale: "en",
  });
}

describe("MobileSearchScreen", () => {
  beforeEach(() => {
    searchHook.useBusinessSearch.mockReset();
    searchHook.useBusinessSearch.mockReturnValue({ data: [], isPending: false });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders every category from the shared taxonomy without a theme toggle", () => {
    renderScreen();

    expect(screen.queryByTestId("landing-theme")).toBeNull();

    for (const category of BUSINESS_CATEGORY_ORDER) {
      expect(screen.getByTestId(`mobile-search-category-${category}`)).toBeTruthy();
    }
  });

  it("shrinks a long category label to fit its measured width", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 120 } as DOMRect);

    renderScreen();

    rectSpy.mockRestore();

    expect(getComputedStyle(screen.getByText("Clothing & footwear")).fontSize).toBe("11px");
  });

  it("shows the category grid and the recent searches on the empty state", async () => {
    renderScreen({
      store: fakeStore([
        { term: "Hardware", kind: "category" },
        { term: "Casa Rosa", kind: "name" },
      ]),
    });

    expect(screen.getByText("Categories")).toBeTruthy();
    expect(screen.getByTestId("mobile-search-category-hardware")).toBeTruthy();

    const recent = await screen.findByTestId("mobile-recent-searches");

    expect(within(recent).getByText("Hardware")).toBeTruthy();
    expect(within(recent).getByText("Category")).toBeTruthy();
    expect(within(recent).getByText("Name")).toBeTruthy();
  });

  it("shows skeleton cards while the search loads without the searching text", () => {
    searchHook.useBusinessSearch.mockReturnValue({ data: [], isPending: true });
    renderScreen();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });

    expect(screen.getByTestId("mobile-search-skeletons")).toBeTruthy();
    expect(screen.queryByText("Searching…")).toBeNull();
  });

  it("browses a category without a term", () => {
    renderScreen();

    fireEvent.click(screen.getByTestId("mobile-search-category-hardware"));

    expect((screen.getByTestId("sidebar-search-input") as HTMLInputElement).value).toBe("Hardware");
    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "", category: "hardware", subcategory: null }),
    );
    expect(screen.getByTestId("mobile-search-status").textContent).toBe("0 businesses found");
  });

  it("browses a category with an empty term and clears it from the empty state", () => {
    renderScreen();

    fireEvent.click(screen.getByTestId("mobile-search-category-hardware"));
    fireEvent.click(screen.getByTestId("sidebar-search-clear"));

    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "", category: "hardware" }),
    );
    expect(
      within(screen.getByTestId("mobile-search-empty")).getByText("0 businesses found"),
    ).toBeTruthy();
    expect(screen.queryByText("No results for “”")).toBeNull();

    fireEvent.click(screen.getByTestId("mobile-search-empty-clear"));

    expect(screen.getByText("Categories")).toBeTruthy();
  });

  it("queries a typed term and renders the results", () => {
    searchHook.useBusinessSearch.mockReturnValue({ data: [RESULT], isPending: false });
    renderScreen();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });

    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "casa", category: null }),
    );
    expect(screen.getByTestId("business-card-s-1")).toBeTruthy();
    expect(screen.getByTestId("mobile-search-scroll-thumb")).toBeTruthy();
    expect(screen.getByTestId("mobile-search-status").textContent).toBe(
      "1 business · name matches · paid plans first",
    );
  });

  it("shows the empty state and clears the search", () => {
    renderScreen();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "zzz" },
    });

    expect(screen.getByTestId("mobile-search-empty")).toBeTruthy();
    expect(screen.getByText("No results for “zzz”")).toBeTruthy();

    fireEvent.click(screen.getByTestId("mobile-search-empty-clear"));

    expect(screen.getByText("Categories")).toBeTruthy();
    expect(screen.queryByTestId("mobile-search-empty")).toBeNull();
  });

  it("runs a recent search", async () => {
    renderScreen({ store: fakeStore([{ term: "Casa Rosa", kind: "name" }]) });

    fireEvent.click(await screen.findByText("Casa Rosa"));

    expect((screen.getByTestId("sidebar-search-input") as HTMLInputElement).value).toBe(
      "Casa Rosa",
    );
    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "Casa Rosa" }),
    );
  });

  it("records the kind of a completed term search", async () => {
    const store = fakeStore();
    searchHook.useBusinessSearch.mockReturnValue({
      data: [],
      isPending: false,
      isSuccess: true,
    });
    renderScreen({ store });

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });

    await waitFor(() => {
      expect(JSON.parse(store.read() ?? "[]")).toEqual([{ term: "casa", kind: "name" }]);
    });
  });

  it("records a category kind for a label search", async () => {
    const store = fakeStore();
    searchHook.useBusinessSearch.mockReturnValue({
      data: [],
      isPending: false,
      isSuccess: true,
    });
    renderScreen({ store });

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "Hardware" },
    });

    await waitFor(() => {
      expect(JSON.parse(store.read() ?? "[]")).toEqual([{ term: "Hardware", kind: "category" }]);
    });
  });

  it("passes the open and delivery chips to the search", () => {
    renderScreen();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });
    fireEvent.click(screen.getByTestId("landing-filter-delivery"));

    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "casa", delivery: true }),
    );
  });

  it("renders the persistent player dock without a duplicate back control", () => {
    renderScreen();

    expect(screen.getByTestId("persistent-player")).toBeTruthy();
    expect(screen.queryByTestId("mobile-search-back")).toBeNull();
  });
}, 15000);
