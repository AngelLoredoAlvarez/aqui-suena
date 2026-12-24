// @vitest-environment jsdom

import type { ProductDetailData } from "@aqui-suena/api/client";
import {
  ProductDetailScreen,
  productDetailContentTopPadding,
} from "@aqui-suena/ui/product-detail/components/product-detail-screen";
import { ProductDetailView } from "@aqui-suena/ui/product-detail/components/product-detail-view";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const DATA: ProductDetailData = {
  product: {
    id: "prod-1",
    businessId: "biz-1",
    name: "Hot cakes (3 pz)",
    description: "Miel maple o lechera",
    price: 3000,
  },
  business: {
    id: "biz-1",
    name: "Desayunos Casa Rosa",
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
    phone: "4871078749",
    address: "Calle Hidalgo 214",
    delivery: true,
    isOpen: true,
  },
  photos: [
    {
      id: "photo-1",
      businessId: "biz-1",
      kind: "product",
      workEntryId: null,
      productId: "prod-1",
      url: "https://img.example.com/photo.png",
    },
  ],
};

describe("ProductDetailView", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the product, business, price and WhatsApp action", () => {
    renderWithProviders(
      <ProductDetailView
        variant="web"
        product={DATA.product}
        business={DATA.business}
        photos={DATA.photos}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Hot cakes (3 pz)")).toBeTruthy();
    expect(screen.getByText("Desayunos Casa Rosa")).toBeTruthy();
    expect(screen.getByText("$30.00")).toBeTruthy();
    expect(screen.getByText("Miel maple o lechera")).toBeTruthy();
    expect(screen.getByText("Información proporcionada por el negocio.")).toBeTruthy();
    expect(screen.getByText("Pedir por WhatsApp")).toBeTruthy();
    expect(screen.queryByTestId("landing-theme")).toBeNull();
  });

  it("shows a carousel with only the product's allowed photos", () => {
    const photo = (
      id: string,
      kind: "product" | "work" | "logo",
      productId: string | null,
      url: string | null = `https://img.example.com/${id}.png`,
    ) => ({
      id,
      businessId: "biz-1",
      kind,
      workEntryId: null,
      productId,
      url,
    });

    const photos = [
      photo("logo", "logo", null),
      photo("other-product", "product", "prod-2"),
      photo("p1", "product", "prod-1"),
      photo("p2", "product", "prod-1"),
      photo("missing", "product", "prod-1", null),
      photo("p3", "product", "prod-1"),
      photo("p4", "product", "prod-1"),
      photo("work", "work", null),
    ];

    renderWithProviders(
      <ProductDetailView
        variant="web"
        product={DATA.product}
        business={DATA.business}
        photos={photos}
      />,
      { locale: "es" },
    );

    const visual = screen.getByTestId("product-detail-photo");

    const current = () =>
      within(within(visual).getByTestId("product-detail-photo-strip-slide-current")).getByAltText(
        "Hot cakes (3 pz)",
      );

    expect(current().getAttribute("src")).toBe("https://img.example.com/p1.png");
    expect(within(visual).getByRole("button", { name: "Ver imagen 3 de 3" })).toBeTruthy();
    expect(within(visual).queryByRole("button", { name: "Ver imagen 4 de 4" })).toBeNull();

    fireEvent.click(within(visual).getByRole("button", { name: "Imagen siguiente" }));
    expect(current().getAttribute("src")).toBe("https://img.example.com/p2.png");
  });

  it("uses the image placeholder when the product has no own photos", () => {
    renderWithProviders(
      <ProductDetailView
        variant="web"
        product={DATA.product}
        business={DATA.business}
        photos={[
          {
            id: "logo",
            businessId: "biz-1",
            kind: "logo",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/logo.png",
          },
          {
            id: "other-product",
            businessId: "biz-1",
            kind: "product",
            workEntryId: null,
            productId: "prod-2",
            url: "https://img.example.com/other.png",
          },
        ]}
      />,
      { locale: "es" },
    );

    const visual = screen.getByTestId("product-detail-photo");

    expect(visual.querySelector('[data-testid="optimized-image"]')).toBeNull();
    expect(visual.querySelector("svg")).toBeTruthy();
    expect(within(visual).queryByRole("button", { name: "Ver imagen 1 de 1" })).toBeNull();
  });

  it("uses the service CTA for health businesses", () => {
    renderWithProviders(
      <ProductDetailView
        variant="mobile"
        product={DATA.product}
        business={{ ...DATA.business, category: "health" }}
        photos={DATA.photos}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Agendar por WhatsApp")).toBeTruthy();
  });

  it("navigates back", () => {
    const onBack = vi.fn();

    renderWithProviders(
      <ProductDetailView
        variant="web"
        product={DATA.product}
        business={DATA.business}
        photos={DATA.photos}
        onBack={onBack}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("product-detail-back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("productDetailContentTopPadding", () => {
  it("uses 8 px on mobile and tablet viewports", () => {
    expect(productDetailContentTopPadding({ variant: "mobile", isXl: false })).toBe(8);
    expect(productDetailContentTopPadding({ variant: "web", isXl: false })).toBe(8);
  });

  it("uses 12 px on the desktop web viewport", () => {
    expect(productDetailContentTopPadding({ variant: "web", isXl: true })).toBe(12);
  });
});

describe("ProductDetailScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the loading state", () => {
    renderWithProviders(
      <ProductDetailScreen productId="prod-1" variant="web" load={() => new Promise(() => {})} />,
      { locale: "es" },
    );

    expect(screen.getByTestId("product-detail-loading")).toBeTruthy();
  });

  it("shows the error state", async () => {
    renderWithProviders(
      <ProductDetailScreen
        productId="prod-1"
        variant="web"
        load={async () => {
          throw new Error("network");
        }}
      />,
      { locale: "es" },
    );

    expect(await screen.findByTestId("product-detail-error")).toBeTruthy();
  });

  it("renders the loaded product", async () => {
    renderWithProviders(
      <ProductDetailScreen productId="prod-1" variant="mobile" load={async () => DATA} />,
      { locale: "es" },
    );

    expect(await screen.findByText("Hot cakes (3 pz)")).toBeTruthy();
    expect(screen.getByTestId("product-detail")).toBeTruthy();
  });
});
