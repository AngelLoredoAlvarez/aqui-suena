// @vitest-environment jsdom

import type { BusinessDetailData } from "@aqui-suena/api/client";
import { BusinessDetailView } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import { BusinessProductsScreen } from "@aqui-suena/ui/business-detail/components/business-products-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return { ...actual, isWeb: false };
});

const DATA: BusinessDetailData = {
  business: {
    id: "biz-1",
    name: "Desayunos Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "4871078749",
    address: "Calle Hidalgo 214, Centro",
    delivery: true,
  },
  hours: [],
  products: { items: [], limit: 20, offset: 0, nextOffset: null },
  photos: { items: [], limit: 20, offset: 0, nextOffset: null },
};

describe("BusinessDetailView on native", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps the call action and opens the dialer", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        onOpenProduct={() => {}}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("business-detail-action-call"));

    expect(open).toHaveBeenCalledWith("tel:4871078749", "_blank", "noopener,noreferrer");
    expect(screen.getByTestId("business-detail-phone").tagName).not.toBe("BUTTON");
    expect(screen.getByTestId("business-detail-action-whatsapp")).toBeTruthy();
  });

  it("keeps the call action in the wide layout", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        onOpenProduct={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-detail-action-call")).toBeTruthy();
    expect(screen.getByTestId("business-detail-action-whatsapp")).toBeTruthy();
    expect(screen.getByTestId("business-detail-action-directions")).toBeTruthy();
    expect(screen.getByTestId("business-detail-phone").tagName).not.toBe("BUTTON");
  });
});

describe("BusinessProductsScreen on native", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the call action", async () => {
    renderWithProviders(
      <BusinessProductsScreen
        businessId="biz-1"
        onOpenProduct={() => {}}
        load={async () => DATA}
      />,
      { locale: "es" },
    );

    expect(await screen.findByTestId("business-products-call")).toBeTruthy();
  });
});
