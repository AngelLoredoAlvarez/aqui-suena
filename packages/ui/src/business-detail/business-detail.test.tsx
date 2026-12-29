// @vitest-environment jsdom

import type { BusinessDetailData } from "@aqui-suena/api/client";
import { businessCoverHeight } from "@aqui-suena/ui/business-detail/components/business-cover";
import {
  BusinessDetailScreen,
  businessDetailContentTopPadding,
} from "@aqui-suena/ui/business-detail/components/business-detail-screen";
import { BusinessDetailView } from "@aqui-suena/ui/business-detail/components/business-detail-view";
import { BusinessProductsScreen } from "@aqui-suena/ui/business-detail/components/business-products-screen";
import { BusinessServicesScreen } from "@aqui-suena/ui/business-detail/components/business-services-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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
    isOpen: true,
  },
  hours: [{ id: "h1", businessId: "biz-1", day: 1, openMinute: 480, closeMinute: 840 }],
  products: {
    items: [
      {
        id: "prod-1",
        businessId: "biz-1",
        name: "Hot cakes (3 pz)",
        description: "Miel maple o lechera",
        price: 3000,
      },
    ],
    limit: 20,
    offset: 0,
    nextOffset: null,
  },
  services: {
    items: [],
    limit: 20,
    offset: 0,
    nextOffset: null,
  },
  photos: {
    items: [
      {
        id: "photo-1",
        businessId: "biz-1",
        kind: "product",
        workEntryId: null,
        productId: "prod-1",
        url: "https://img.example.com/photo.png",
      },
      {
        id: "photo-work-1",
        businessId: "biz-1",
        kind: "work",
        workEntryId: "work-1",
        productId: null,
        url: "https://img.example.com/work.png",
      },
    ],
    limit: 20,
    offset: 0,
    nextOffset: null,
  },
  workEntries: {
    items: [
      {
        id: "work-1",
        businessId: "biz-1",
        title: "Reparación de fugas",
        description: "Detección de fuga y cambio de conexiones dañadas.",
      },
    ],
    limit: 20,
    offset: 0,
    nextOffset: null,
  },
};

const SERVICE = {
  id: "svc-1",
  businessId: "biz-1",
  name: "Reparación de fugas",
  description: "Detección y reparación en tubería",
  basePrice: 40000,
};

const QUOTE_SERVICE = {
  id: "svc-2",
  businessId: "biz-1",
  name: "Instalación de calentador",
  description: null,
  basePrice: null,
};

describe("BusinessDetailView", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the business logo as a contained mark instead of a hero banner", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={[
          ...DATA.photos.items,
          {
            id: "logo-1",
            businessId: "biz-1",
            kind: "logo",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/logo.png",
          },
        ]}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    const logo = screen.getByTestId("business-detail-logo");

    expect(logo.querySelector('[data-testid="optimized-image"]')).toBeTruthy();
    expect(screen.queryByTestId("business-detail-hero")).toBeNull();
  });

  it("fills the logo container with the logo image", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={[
          ...DATA.photos.items,
          {
            id: "logo-1",
            businessId: "biz-1",
            kind: "logo",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/logo.png",
          },
        ]}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    const logo = screen.getByTestId("business-detail-logo");
    const image = logo.querySelector<HTMLElement>('[data-testid="optimized-image"]');

    expect(image).not.toBeNull();
    expect(getComputedStyle(image as HTMLElement).width).toBe("100%");
    expect(getComputedStyle(image as HTMLElement).height).toBe("100%");
  });

  it("renders the cover banner above the logo on the wide detail", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={[
          ...DATA.photos.items,
          {
            id: "logo-1",
            businessId: "biz-1",
            kind: "logo",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/logo.png",
          },
          {
            id: "cover-1",
            businessId: "biz-1",
            kind: "cover",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/cover.png",
          },
        ]}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    const cover = screen.getByTestId("business-detail-cover");

    expect(cover.querySelector('[data-testid="optimized-image"]')).toBeTruthy();
    expect(cover.querySelector('[alt="Desayunos Casa Rosa"]')).toBeTruthy();
    expect(
      screen.getByTestId("business-detail-logo").querySelector("img")?.getAttribute("src"),
    ).toBe("https://img.example.com/logo.png");
    expect(screen.queryByTestId("business-detail-hero")).toBeNull();
  });

  it("renders both the cover banner and the logo on the mobile detail", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={[
          ...DATA.photos.items,
          {
            id: "logo-1",
            businessId: "biz-1",
            kind: "logo",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/logo.png",
          },
          {
            id: "cover-1",
            businessId: "biz-1",
            kind: "cover",
            workEntryId: null,
            productId: null,
            url: "https://img.example.com/cover.png",
          },
        ]}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(
      screen.getByTestId("business-detail-cover").querySelector('[data-testid="optimized-image"]'),
    ).toBeTruthy();
    expect(
      screen.getByTestId("business-detail-logo").querySelector('[data-testid="optimized-image"]'),
    ).toBeTruthy();
  });

  it("omits the cover banner when the business has no cover", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.queryByTestId("business-detail-cover")).toBeNull();
  });

  it("uses the designed cover heights for mobile and wide variants", () => {
    expect(businessCoverHeight({ variant: "mobile", spacious: false })).toBe(100);
    expect(businessCoverHeight({ variant: "web", spacious: false })).toBe(140);
    expect(businessCoverHeight({ variant: "web", spacious: true })).toBe(220);
  });

  it("shows initials when the business has no logo instead of using other photos", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    const logo = screen.getByTestId("business-detail-logo");
    const initials = logo.querySelector("span");

    expect(logo.querySelector('[data-testid="optimized-image"]')).toBeNull();
    expect(logo.textContent).toBe("DC");
    expect(initials).toBeTruthy();
    const lineHeight = initials === null ? "" : getComputedStyle(initials).lineHeight;
    if (lineHeight !== "" && lineHeight !== "normal") {
      expect(Number.parseFloat(lineHeight)).toBeLessThanOrEqual(40);
    }
    expect(screen.queryByTestId("business-detail-hero")).toBeNull();
  });

  it("renders Abierto and the delivery badge from the business data", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={{ ...DATA.business, delivery: true, isOpen: true }}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-detail-status").textContent).toBe("Abierto");
    expect(screen.getByTestId("business-detail-delivery").textContent).toBe("Servicio a domicilio");
  });

  it("renders Cerrado and omits the delivery badge when the business is closed without delivery", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={{ ...DATA.business, delivery: false, isOpen: false }}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-detail-status").textContent).toBe("Cerrado");
    expect(screen.queryByTestId("business-detail-delivery")).toBeNull();
  });

  it("renders the business, contact, hours and products", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);

    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Desayunos Casa Rosa")).toBeTruthy();
    expect(screen.getAllByText("4871078749")).toHaveLength(2);
    expect(screen.getByText("Calle Hidalgo 214, Centro")).toBeTruthy();
    expect(screen.getByText("Lun 8:00 AM – 2:00 PM")).toBeTruthy();
    expect(screen.getByText("Hot cakes (3 pz)")).toBeTruthy();
    expect(screen.getByText("$30.00")).toBeTruthy();
    expect(screen.queryByText("Miel maple o lechera")).toBeNull();
    expect(screen.getByText("1 producto")).toBeTruthy();
    expect(screen.getByTestId("business-detail-action-whatsapp")).toBeTruthy();
    expect(screen.getByTestId("business-detail-action-directions")).toBeTruthy();
    expect(screen.queryByTestId("business-detail-action-call")).toBeNull();
    expect(screen.getByTestId("business-detail-contact-scroll-thumb")).toBeTruthy();
    expect(screen.getByTestId("business-detail-products-scroll-thumb")).toBeTruthy();

    fireEvent.click(screen.getByTestId("business-detail-phone"));
    fireEvent.click(screen.getByTestId("business-detail-address"));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByTestId("business-detail-phone").tagName).not.toBe("BUTTON");

    open.mockRestore();
  });

  it("renders registered services in the wide catalog panel", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={[]}
        services={[SERVICE, QUOTE_SERVICE]}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("2 servicios")).toBeTruthy();
    expect(screen.getByText("Reparación de fugas")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("Instalación de calentador")).toBeTruthy();
    expect(screen.getByText("Precio a cotizar")).toBeTruthy();
    expect(screen.queryByText("Detección y reparación en tubería")).toBeNull();
    expect(screen.getByTestId("business-detail-service-svc-1")).toBeTruthy();
    expect(
      screen
        .getByTestId("business-detail-service-svc-1")
        .querySelector('[data-testid="optimized-image"]'),
    ).toBeTruthy();
    expect(screen.getByTestId("business-detail-products-scroll-thumb")).toBeTruthy();
  });

  it("opens the services list from the mobile business detail instead of rendering services inline", () => {
    const onOpenServices = vi.fn();

    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={[]}
        services={[SERVICE]}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        onOpenServices={onOpenServices}
      />,
      { locale: "es" },
    );

    expect(screen.queryByText("Reparación de fugas")).toBeNull();
    expect(screen.getByText("Ver servicios")).toBeTruthy();
    expect(screen.getByText("1 servicio")).toBeTruthy();

    fireEvent.click(screen.getByTestId("business-detail-services"));

    expect(onOpenServices).toHaveBeenCalledTimes(1);
  });

  it("renders the mobile WhatsApp and directions actions without the call action on web", () => {
    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.queryByTestId("business-detail-action-call")).toBeNull();
    expect(screen.queryByText("Llamar")).toBeNull();
    expect(screen.getByTestId("business-detail-action-whatsapp")).toBeTruthy();
    expect(screen.getByTestId("business-detail-action-directions")).toBeTruthy();
    expect(screen.getByText("Cómo llegar")).toBeTruthy();
    expect(screen.getByTestId("business-detail-phone").tagName).not.toBe("BUTTON");
    fireEvent.click(screen.getByTestId("business-detail-phone"));
  });

  it("leaves the back button to the mobile shell", () => {
    const onBack = vi.fn();

    renderWithProviders(
      <BusinessDetailView
        variant="mobile"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onBack={onBack}
        onOpenProduct={() => {}}
        onOpenService={() => {}}
      />,
      { locale: "es" },
    );

    expect(screen.queryByTestId("business-detail-back")).toBeNull();
    expect(screen.queryByText("Aquí Suena")).toBeNull();
  });

  it("navigates to a product and reports content", () => {
    const onOpenProduct = vi.fn();
    const onReport = vi.fn();
    const onBack = vi.fn();

    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={DATA.products.items}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onBack={onBack}
        onOpenProduct={onOpenProduct}
        onOpenService={() => {}}
        onReport={onReport}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("business-detail-product-prod-1"));
    fireEvent.click(screen.getByTestId("business-detail-report"));
    fireEvent.click(screen.getByTestId("business-detail-back"));

    expect(onOpenProduct).toHaveBeenCalledWith("prod-1");
    expect(onReport).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("navigates to a service from the wide catalog panel", () => {
    const onOpenService = vi.fn();

    renderWithProviders(
      <BusinessDetailView
        variant="web"
        business={DATA.business}
        hours={DATA.hours}
        products={[]}
        services={[SERVICE]}
        photos={DATA.photos.items}
        workEntries={DATA.workEntries.items}
        onOpenProduct={() => {}}
        onOpenService={onOpenService}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("business-detail-service-svc-1"));

    expect(onOpenService).toHaveBeenCalledWith("svc-1");
  });
});

describe("businessDetailContentTopPadding", () => {
  it("uses 8 px on the mobile variant", () => {
    expect(
      businessDetailContentTopPadding({ variant: "mobile", isXl: false, viewportHeight: 844 }),
    ).toBe(8);
  });

  it("uses 12 px on tablet and compact wide viewports", () => {
    expect(
      businessDetailContentTopPadding({ variant: "web", isXl: false, viewportHeight: 768 }),
    ).toBe(12);
    expect(
      businessDetailContentTopPadding({ variant: "web", isXl: true, viewportHeight: 707 }),
    ).toBe(12);
    expect(businessDetailContentTopPadding({ variant: "web", isXl: true, viewportHeight: 0 })).toBe(
      20,
    );
  });

  it("uses 20 px on spacious wide viewports", () => {
    expect(
      businessDetailContentTopPadding({ variant: "web", isXl: true, viewportHeight: 900 }),
    ).toBe(20);
  });
});

describe("BusinessDetailScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the loading state", () => {
    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="web"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        load={() => new Promise(() => {})}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-detail-loading")).toBeTruthy();
    expect(screen.getByTestId("business-detail-cover-skeleton")).toBeTruthy();
  });

  it("shows the cover skeleton on the mobile loading state", () => {
    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="mobile"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        load={() => new Promise(() => {})}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-detail-cover-skeleton")).toBeTruthy();
  });

  it("shows the error state when the load fails", async () => {
    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="web"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        load={async () => {
          throw new Error("network");
        }}
      />,
      { locale: "es" },
    );

    expect(await screen.findByTestId("business-detail-error")).toBeTruthy();
  });

  it("renders the loaded business", async () => {
    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="mobile"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        load={async () => DATA}
      />,
      { locale: "es" },
    );

    expect(await screen.findByText("Desayunos Casa Rosa")).toBeTruthy();
    expect(screen.getByTestId("business-detail")).toBeTruthy();
  });

  it("opens the products screen from the mobile business detail", async () => {
    const onOpenProducts = vi.fn();

    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="mobile"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        onOpenProducts={onOpenProducts}
        load={async () => DATA}
      />,
      { locale: "es" },
    );

    fireEvent.click(await screen.findByTestId("business-detail-products"));

    expect(onOpenProducts).toHaveBeenCalledTimes(1);
  });

  it("opens the services screen from the mobile business detail", async () => {
    const onOpenServices = vi.fn();

    renderWithProviders(
      <BusinessDetailScreen
        businessId="biz-1"
        variant="mobile"
        onOpenProduct={() => {}}
        onOpenService={() => {}}
        onOpenServices={onOpenServices}
        load={async () => ({
          ...DATA,
          products: { items: [], limit: 20, offset: 0, nextOffset: null },
          services: { items: [SERVICE], limit: 20, offset: 0, nextOffset: null },
        })}
      />,
      { locale: "es" },
    );

    fireEvent.click(await screen.findByTestId("business-detail-services"));

    expect(onOpenServices).toHaveBeenCalledTimes(1);
  });
});

describe("BusinessProductsScreen", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the loading skeleton", () => {
    renderWithProviders(
      <BusinessProductsScreen
        businessId="biz-1"
        onOpenProduct={() => {}}
        load={() => new Promise(() => {})}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-products-loading")).toBeTruthy();
  });

  it("lists the products and opens one", async () => {
    const onOpenProduct = vi.fn();

    renderWithProviders(
      <BusinessProductsScreen
        businessId="biz-1"
        onOpenProduct={onOpenProduct}
        load={async () => DATA}
      />,
      { locale: "es" },
    );

    expect(await screen.findByText("Hot cakes (3 pz)")).toBeTruthy();
    expect(screen.queryByText("Miel maple o lechera")).toBeNull();
    const products = screen.getByTestId("business-products");
    expect(getComputedStyle(products.firstElementChild as Element).paddingTop).toBe("8px");
    expect(screen.getByTestId("business-products-scroll-thumb")).toBeTruthy();
    fireEvent.click(screen.getByTestId("business-detail-product-prod-1"));

    expect(onOpenProduct).toHaveBeenCalledWith("prod-1");
  });
});

describe("BusinessServicesScreen", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the loading skeleton", () => {
    renderWithProviders(
      <BusinessServicesScreen
        businessId="biz-1"
        onOpenService={() => {}}
        load={() => new Promise(() => {})}
      />,
      { locale: "es" },
    );

    expect(screen.getByTestId("business-services-loading")).toBeTruthy();
    expect(screen.getByTestId("business-services-skeleton-card")).toBeTruthy();
  });

  it("lists the services with prices and quote labels", async () => {
    const onOpenService = vi.fn();

    renderWithProviders(
      <BusinessServicesScreen
        businessId="biz-1"
        onOpenService={onOpenService}
        load={async () => ({
          ...DATA,
          products: { items: [], limit: 20, offset: 0, nextOffset: null },
          services: { items: [SERVICE, QUOTE_SERVICE], limit: 20, offset: 0, nextOffset: null },
        })}
      />,
      { locale: "es" },
    );

    expect(await screen.findByText("Reparación de fugas")).toBeTruthy();
    expect(screen.getByText("Instalación de calentador")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("Precio a cotizar")).toBeTruthy();
    expect(screen.queryByText("Detección y reparación en tubería")).toBeNull();
    expect(screen.getByText("2 servicios")).toBeTruthy();
    expect(screen.getByTestId("business-services")).toBeTruthy();
    expect(screen.getByTestId("business-services-scroll-thumb")).toBeTruthy();
    expect(
      screen
        .getByTestId("business-detail-service-svc-1")
        .querySelector('[data-testid="optimized-image"]'),
    ).toBeTruthy();

    fireEvent.click(screen.getByTestId("business-detail-service-svc-1"));

    expect(onOpenService).toHaveBeenCalledWith("svc-1");
  });
});
