// @vitest-environment jsdom

import { BUSINESS_CATEGORY_ORDER } from "@aqui-suena/api/categories";
import type { AdsCarouselItem } from "@aqui-suena/api/client";
import { LandingSidebar } from "@aqui-suena/ui/player-landing/components/landing-sidebar";
import type { RecentSearch, RecentSearchStore } from "@aqui-suena/ui/search/recent-searches";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const searchHook = vi.hoisted(() => ({ useBusinessSearch: vi.fn() }));

vi.mock("@aqui-suena/ui/search/hooks/use-business-search", () => ({
  useBusinessSearch: searchHook.useBusinessSearch,
}));

vi.mock("@aqui-suena/ui/search/hooks/use-debounced-value", () => ({
  useDebouncedValue: (value: string) => value,
}));

const ITEMS: readonly [AdsCarouselItem, AdsCarouselItem] = [
  {
    id: "a",
    imageUrl: "https://example.com/a.png",
    alt: "Ad A",
    name: "Casa Rosa",
    category: "food",
    delivery: true,
    plan: "community",
    isOpen: true,
  },
  {
    id: "b",
    imageUrl: "https://example.com/b.png",
    alt: "Ad B",
    name: "Dental Sonrisa",
    category: "health",
    delivery: false,
    plan: "trades",
    isOpen: false,
  },
];

const SEARCH_RESULTS = [
  {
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
    match: "name",
    product: null,
  },
];

function renderSidebar(
  items: readonly AdsCarouselItem[] = ITEMS,
  width = 380,
  recentSearchStore?: RecentSearchStore,
) {
  return renderWithProviders(
    <LandingSidebar items={items} width={width} recentSearchStore={recentSearchStore} />,
    { locale: "en" },
  );
}

function fakeRecentStore(initial: readonly (string | RecentSearch)[] = []) {
  let value = initial.length > 0 ? JSON.stringify(initial) : null;

  return {
    getItem: vi.fn(async () => value),
    setItem: vi.fn(async (_key: string, next: string) => {
      value = next;
    }),
    read: () => value,
  };
}

describe("LandingSidebar", () => {
  beforeEach(() => {
    searchHook.useBusinessSearch.mockReset();
    searchHook.useBusinessSearch.mockReturnValue({ data: [], isPending: false });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the search field, filters and business cards", () => {
    renderSidebar();

    expect(screen.getByTestId("landing-sidebar")).toBeTruthy();
    expect(screen.getByTestId("sidebar-search-input")).toBeTruthy();
    expect(screen.getByText("Businesses")).toBeTruthy();
    expect(screen.getByTestId("business-card-a")).toBeTruthy();
    expect(screen.getByTestId("business-card-b")).toBeTruthy();
  });

  it("opens the selected business card", () => {
    const onSelectBusiness = vi.fn();

    renderWithProviders(
      <LandingSidebar items={ITEMS} width={380} onSelectBusiness={onSelectBusiness} />,
      { locale: "en" },
    );

    fireEvent.click(screen.getByTestId("business-card-a"));

    expect(onSelectBusiness).toHaveBeenCalledWith("a");
  });

  it("shows the search results and the status line", () => {
    searchHook.useBusinessSearch.mockReturnValue({ data: SEARCH_RESULTS, isPending: false });
    renderSidebar();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });

    expect(screen.getByTestId("business-card-s-1")).toBeTruthy();
    expect(screen.getByTestId("sidebar-search-status").textContent).toBe(
      "1 business · name matches · paid plans first",
    );
    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "casa" }),
      { enabled: true },
    );
  });

  it("shows the empty state and clears the query", () => {
    renderSidebar();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "zzz" },
    });

    expect(screen.getByTestId("sidebar-search-empty")).toBeTruthy();
    expect(screen.getByText("No results for “zzz”")).toBeTruthy();

    fireEvent.click(screen.getByTestId("sidebar-search-empty-clear"));

    expect(screen.getByTestId("business-card-a")).toBeTruthy();
    expect(screen.queryByTestId("sidebar-search-empty")).toBeNull();
  });

  it("shows the stored recent searches while the empty field is focused", async () => {
    const store = fakeRecentStore([
      { term: "Hardware", kind: "category" },
      { term: "Casa Rosa", kind: "name" },
    ]);
    renderSidebar(ITEMS, 380, store);

    fireEvent.focus(screen.getByTestId("sidebar-search-input"));

    const section = await screen.findByTestId("sidebar-recent-searches");

    expect(within(section).getByText("Hardware")).toBeTruthy();
    expect(within(section).getByText("Casa Rosa")).toBeTruthy();
    expect(within(section).getByText("Category")).toBeTruthy();
    expect(within(section).getByText("Name")).toBeTruthy();
  });

  it("hides the recent searches once the field has a term", async () => {
    const store = fakeRecentStore(["Hardware"]);
    renderSidebar(ITEMS, 380, store);

    const input = screen.getByTestId("sidebar-search-input");
    fireEvent.focus(input);
    await screen.findByTestId("sidebar-recent-searches");

    fireEvent.change(input, { target: { value: "casa" } });

    expect(screen.queryByTestId("sidebar-recent-searches")).toBeNull();
  });

  it("hides the recent searches when the field loses focus", async () => {
    const store = fakeRecentStore(["Hardware"]);
    renderSidebar(ITEMS, 380, store);

    const input = screen.getByTestId("sidebar-search-input");
    fireEvent.focus(input);
    await screen.findByTestId("sidebar-recent-searches");

    fireEvent.blur(input);

    expect(screen.queryByTestId("sidebar-recent-searches")).toBeNull();
  });

  it("reopens the recent searches after clearing the field", async () => {
    const store = fakeRecentStore(["Hardware"]);
    renderSidebar(ITEMS, 380, store);

    const input = screen.getByTestId("sidebar-search-input");
    fireEvent.focus(input);
    await screen.findByTestId("sidebar-recent-searches");

    fireEvent.change(input, { target: { value: "casa" } });
    expect(screen.queryByTestId("sidebar-recent-searches")).toBeNull();

    fireEvent.click(screen.getByTestId("sidebar-search-clear"));

    expect(await screen.findByTestId("sidebar-recent-searches")).toBeTruthy();
  });

  it("runs the search selected from the recent list", async () => {
    const store = fakeRecentStore(["Hardware"]);
    renderSidebar(ITEMS, 380, store);

    fireEvent.focus(screen.getByTestId("sidebar-search-input"));

    const recent = await screen.findByTestId("sidebar-recent-searches");
    fireEvent.click(within(recent).getByText("Hardware"));

    expect((screen.getByTestId("sidebar-search-input") as HTMLInputElement).value).toBe("Hardware");
    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "Hardware" }),
      { enabled: true },
    );
  });

  it("remembers a completed search", async () => {
    const store = fakeRecentStore();
    searchHook.useBusinessSearch.mockReturnValue({
      data: [],
      isPending: false,
      isSuccess: true,
    });
    renderSidebar(ITEMS, 380, store);

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });

    await waitFor(() => {
      expect(JSON.parse(store.read() ?? "[]")).toEqual([{ term: "casa", kind: "name" }]);
    });
    expect(store.setItem).toHaveBeenCalled();
  });

  it("records a category kind for a label search", async () => {
    const store = fakeRecentStore();
    searchHook.useBusinessSearch.mockReturnValue({
      data: [],
      isPending: false,
      isSuccess: true,
    });
    renderSidebar(ITEMS, 380, store);

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "Hardware" },
    });

    await waitFor(() => {
      expect(JSON.parse(store.read() ?? "[]")).toEqual([{ term: "Hardware", kind: "category" }]);
    });
  });

  it("derives the kind of a legacy stored term", async () => {
    renderSidebar(ITEMS, 380, fakeRecentStore(["Hardware"]));

    fireEvent.focus(screen.getByTestId("sidebar-search-input"));

    const section = await screen.findByTestId("sidebar-recent-searches");

    expect(within(section).getByText("Category")).toBeTruthy();
  });

  it("does not open an empty recent searches section", () => {
    renderSidebar(ITEMS, 380, fakeRecentStore());

    fireEvent.focus(screen.getByTestId("sidebar-search-input"));

    expect(screen.queryByTestId("sidebar-recent-searches")).toBeNull();
  });

  it("passes the selected category filter to the search", () => {
    searchHook.useBusinessSearch.mockReturnValue({ data: SEARCH_RESULTS, isPending: false });
    renderSidebar();

    fireEvent.change(screen.getByTestId("sidebar-search-input"), {
      target: { value: "casa" },
    });
    fireEvent.click(screen.getByTestId("landing-filter-category:health"));

    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "casa", category: "health" }),
      { enabled: true },
    );
  });

  it("renders a chip and a label for a category added by the taxonomy", () => {
    renderSidebar([
      { ...ITEMS[0], id: "c", name: "Refacciones del Norte", category: "auto-parts" },
    ]);

    expect(screen.getByTestId("landing-filter-category:auto-parts")).toBeTruthy();
    expect(screen.getAllByText("Auto parts").length).toBeGreaterThan(0);
  });

  it("renders a filter chip for every taxonomy category plus all/open/delivery", () => {
    renderSidebar();

    for (const category of BUSINESS_CATEGORY_ORDER) {
      expect(screen.getByTestId(`landing-filter-category:${category}`)).toBeTruthy();
    }

    expect(screen.getByTestId("landing-filter-all")).toBeTruthy();
    expect(screen.getByTestId("landing-filter-open")).toBeTruthy();
    expect(screen.getByTestId("landing-filter-delivery")).toBeTruthy();
  });

  it("pans the category chips row by dragging", () => {
    renderSidebar();

    const row = screen.getByTestId("landing-sidebar-filters-scroll");

    fireEvent.pointerDown(row, { button: 0, clientX: 300, clientY: 20 });
    fireEvent.pointerMove(row, { clientX: 240, clientY: 20 });

    expect(row.scrollLeft).toBe(60);
  });

  it("pans the business list vertically by dragging", () => {
    renderSidebar();

    const list = screen.getByTestId("landing-sidebar-scroll");

    fireEvent.pointerDown(list, { button: 0, clientX: 20, clientY: 300 });
    fireEvent.pointerMove(list, { clientX: 20, clientY: 240 });

    expect(list.scrollTop).toBe(60);
  });

  it("scrolls the category chips row with the mouse wheel", () => {
    renderSidebar();

    const row = screen.getByTestId("landing-sidebar-filters-scroll");

    fireEvent.wheel(row, { deltaY: 120 });

    expect(row.scrollLeft).toBe(120);
  });

  it("keeps a drag over a filter chip from selecting it", () => {
    renderSidebar();

    const chip = screen.getByTestId("landing-filter-category:food");

    fireEvent.pointerDown(chip, { button: 0, clientX: 300, clientY: 20 });
    fireEvent.pointerMove(chip, { clientX: 240, clientY: 20 });
    fireEvent.pointerUp(chip, { clientX: 240, clientY: 20 });
    fireEvent.click(chip);

    expect(screen.getByTestId("business-card-b")).toBeTruthy();
  });

  it("still selects a filter chip on a plain tap", () => {
    renderSidebar();

    const chip = screen.getByTestId("landing-filter-category:food");

    fireEvent.pointerDown(chip, { button: 0, clientX: 300, clientY: 20 });
    fireEvent.pointerUp(chip, { clientX: 300, clientY: 20 });
    fireEvent.click(chip);

    expect(screen.queryByTestId("business-card-b")).toBeNull();
  });

  it("shows the custom scrollbar only while hovering the list", () => {
    renderSidebar();

    const scroll = screen.getByTestId("landing-sidebar-scroll") as HTMLElement;
    Object.defineProperty(scroll, "clientHeight", { configurable: true, value: 200 });
    Object.defineProperty(scroll, "scrollHeight", { configurable: true, value: 600 });
    fireEvent.scroll(scroll);

    const area = screen.getByTestId("landing-sidebar-scroll-area");
    const thumb = screen.getByTestId("landing-sidebar-scroll-thumb");

    expect(scroll.classList.contains("hide-native-scrollbar")).toBe(true);
    expect(thumb.getAttribute("data-visible")).toBe("false");

    fireEvent(area, new Event("pointerenter"));
    expect(thumb.getAttribute("data-visible")).toBe("true");

    fireEvent(area, new Event("pointerleave"));
    expect(thumb.getAttribute("data-visible")).toBe("false");
  });

  it("keeps the filter chips on one horizontally scrollable row", () => {
    renderSidebar();

    const scroll = screen.getByTestId("landing-sidebar-filters-scroll") as HTMLElement;
    Object.defineProperty(scroll, "clientWidth", { configurable: true, value: 300 });
    Object.defineProperty(scroll, "scrollWidth", { configurable: true, value: 700 });
    fireEvent.scroll(scroll);

    expect(scroll.classList.contains("hide-native-scrollbar")).toBe(true);
    expect(getComputedStyle(scroll).flexDirection).toBe("row");

    for (const filter of ["all", "category:food", "category:health", "open", "delivery"]) {
      expect(scroll.contains(screen.getByTestId(`landing-filter-${filter}`))).toBe(true);
    }

    const area = screen.getByTestId("landing-sidebar-filters-scroll-area");
    const thumb = screen.getByTestId("landing-sidebar-filters-scroll-thumb");

    fireEvent(area, new Event("pointerenter"));
    expect(thumb.getAttribute("data-visible")).toBe("true");

    fireEvent(area, new Event("pointerleave"));
    expect(thumb.getAttribute("data-visible")).toBe("false");
  });

  it("filters the visible cards by delivery", () => {
    renderSidebar();

    fireEvent.click(screen.getByTestId("landing-filter-delivery"));

    expect(screen.getByTestId("business-card-a")).toBeTruthy();
    expect(screen.queryByTestId("business-card-b")).toBeNull();
  });

  it("browses the directory when a category chip is selected without a term", () => {
    searchHook.useBusinessSearch.mockReturnValue({ data: SEARCH_RESULTS, isPending: false });
    renderSidebar();

    fireEvent.click(screen.getByTestId("landing-filter-category:health"));

    expect(searchHook.useBusinessSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "", category: "health" }),
      { enabled: true },
    );
    expect(screen.getByTestId("business-card-s-1")).toBeTruthy();
    expect(screen.getByTestId("sidebar-search-status").textContent).toBe(
      "1 business · category Health · paid plans first",
    );
  });

  it("clears the category browse from the empty state", () => {
    renderSidebar();

    fireEvent.click(screen.getByTestId("landing-filter-category:health"));

    expect(
      within(screen.getByTestId("sidebar-search-empty")).getByText("0 businesses found"),
    ).toBeTruthy();

    fireEvent.click(screen.getByTestId("sidebar-search-empty-clear"));

    expect(screen.getByTestId("business-card-a")).toBeTruthy();
    expect(screen.getByTestId("business-card-b")).toBeTruthy();
  });

  it("dedupes items with the same id", () => {
    const item = ITEMS[0];
    renderSidebar([item, item]);

    expect(screen.getAllByTestId(`business-card-${item.id}`)).toHaveLength(1);
  });

  it("renders the footer legal links", () => {
    renderSidebar();

    expect(screen.getByText("Privacy notice")).toBeTruthy();
    expect(screen.getByText("Terms and conditions")).toBeTruthy();
    expect(screen.getByText("Report content")).toBeTruthy();
  });

  it("hides the footer legal links when asked", () => {
    renderWithProviders(<LandingSidebar items={ITEMS} width={380} showLegalLinks={false} />, {
      locale: "en",
    });

    expect(screen.queryByText("Privacy notice")).toBeNull();
    expect(screen.queryByText("Terms and conditions")).toBeNull();
    expect(screen.queryByText("Report content")).toBeNull();
  });
});

describe("LandingSidebar report link", () => {
  afterEach(cleanup);

  it("reports the selected business", () => {
    const onOpenReport = vi.fn();

    renderWithProviders(<LandingSidebar items={ITEMS} width={380} onOpenReport={onOpenReport} />, {
      locale: "en",
    });

    fireEvent.click(screen.getByTestId("business-card-a"));
    fireEvent.click(screen.getByTestId("landing-report-content"));

    expect(onOpenReport).toHaveBeenCalledWith("a");
  });

  it("keeps the report link disabled until a business is selected", () => {
    const onOpenReport = vi.fn();

    renderWithProviders(<LandingSidebar items={ITEMS} width={380} onOpenReport={onOpenReport} />, {
      locale: "en",
    });

    const link = screen.getByTestId("landing-report-content");
    expect(link.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(link);

    expect(onOpenReport).not.toHaveBeenCalled();
  });
});
