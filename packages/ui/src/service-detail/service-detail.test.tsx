// @vitest-environment jsdom

import type { ServiceDetailData } from "@aqui-suena/api/client";
import {
  ServiceDetailScreen,
  serviceDetailContentTopPadding,
} from "@aqui-suena/ui/service-detail/components/service-detail-screen";
import { ServiceDetailView } from "@aqui-suena/ui/service-detail/components/service-detail-view";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const DATA: ServiceDetailData = {
  service: {
    id: "svc-1",
    businessId: "biz-1",
    name: "Reparación de fugas",
    description: "Detección y reparación en tubería",
    basePrice: 40000,
  },
  business: {
    id: "biz-1",
    name: "Plomería El Buen Caño",
    category: "trades",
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
      id: "photo-product",
      businessId: "biz-1",
      kind: "product",
      workEntryId: null,
      productId: "prod-1",
      url: "https://img.example.com/product.png",
    },
    {
      id: "photo-work-1",
      businessId: "biz-1",
      kind: "work",
      workEntryId: "work-1",
      productId: null,
      url: "https://img.example.com/fugas.png",
    },
  ],
  workEntries: [
    {
      id: "work-1",
      businessId: "biz-1",
      title: "Reparación de fugas",
      description: "Detección de fuga y cambio de conexiones dañadas.",
    },
  ],
};

describe("ServiceDetailView", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the service, business, price and WhatsApp action", () => {
    renderWithProviders(
      <ServiceDetailView
        variant="web"
        service={DATA.service}
        business={DATA.business}
        photos={DATA.photos}
        workEntries={DATA.workEntries}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Reparación de fugas")).toBeTruthy();
    expect(screen.getByText("Plomería El Buen Caño")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("Detección y reparación en tubería")).toBeTruthy();
    expect(screen.getByText("Servicio")).toBeTruthy();
    expect(screen.getByText("Información proporcionada por el negocio.")).toBeTruthy();
    expect(screen.getByText("Pedir por WhatsApp")).toBeTruthy();
    expect(screen.getByTestId("service-detail-visual")).toBeTruthy();
    expect(
      screen.getByTestId("service-detail-visual").querySelector('[data-testid="optimized-image"]'),
    ).toBeTruthy();
    expect(screen.queryByTestId("landing-theme")).toBeNull();
  });

  it("keeps the store placeholder when the service has no work photo", () => {
    renderWithProviders(
      <ServiceDetailView
        variant="web"
        service={DATA.service}
        business={DATA.business}
        photos={[]}
        workEntries={DATA.workEntries}
      />,
      { locale: "es" },
    );

    const visual = screen.getByTestId("service-detail-visual");

    expect(visual.querySelector('[data-testid="optimized-image"]')).toBeNull();
    expect(visual.querySelector("svg")).toBeTruthy();
  });

  it("shows a carousel with the matching work entry's photos", () => {
    const photos = [
      ...DATA.photos,
      {
        id: "photo-work-2",
        businessId: "biz-1",
        kind: "work",
        workEntryId: "work-1",
        productId: null,
        url: "https://img.example.com/fugas-2.png",
      },
      {
        id: "photo-other-work",
        businessId: "biz-1",
        kind: "work",
        workEntryId: "work-2",
        productId: null,
        url: "https://img.example.com/other.png",
      },
    ];

    renderWithProviders(
      <ServiceDetailView
        variant="web"
        service={DATA.service}
        business={DATA.business}
        photos={photos}
        workEntries={DATA.workEntries}
      />,
      { locale: "es" },
    );

    const visual = screen.getByTestId("service-detail-visual");

    const current = () =>
      within(within(visual).getByTestId("service-detail-visual-strip-slide-current")).getByAltText(
        "Reparación de fugas",
      );

    expect(current().getAttribute("src")).toBe("https://img.example.com/fugas.png");
    expect(within(visual).getByRole("button", { name: "Ver imagen 2 de 2" })).toBeTruthy();

    fireEvent.click(within(visual).getByRole("button", { name: "Imagen siguiente" }));
    expect(current().getAttribute("src")).toBe("https://img.example.com/fugas-2.png");
  });

  it("shows the quote label when the service has no base price", () => {
    renderWithProviders(
      <ServiceDetailView
        variant="mobile"
        service={{ ...DATA.service, basePrice: null }}
        business={DATA.business}
        photos={DATA.photos}
        workEntries={DATA.workEntries}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Precio a cotizar")).toBeTruthy();
  });

  it("uses the book CTA for health businesses", () => {
    renderWithProviders(
      <ServiceDetailView
        variant="mobile"
        service={DATA.service}
        business={{ ...DATA.business, category: "health" }}
        photos={DATA.photos}
        workEntries={DATA.workEntries}
      />,
      { locale: "es" },
    );

    expect(screen.getByText("Agendar por WhatsApp")).toBeTruthy();
  });

  it("navigates back", () => {
    const onBack = vi.fn();

    renderWithProviders(
      <ServiceDetailView
        variant="web"
        service={DATA.service}
        business={DATA.business}
        photos={DATA.photos}
        workEntries={DATA.workEntries}
        onBack={onBack}
      />,
      { locale: "es" },
    );

    fireEvent.click(screen.getByTestId("service-detail-back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("serviceDetailContentTopPadding", () => {
  it("uses 8 px on mobile and tablet viewports", () => {
    expect(serviceDetailContentTopPadding({ variant: "mobile", isXl: false })).toBe(8);
    expect(serviceDetailContentTopPadding({ variant: "web", isXl: false })).toBe(8);
  });

  it("uses 12 px on the desktop web viewport", () => {
    expect(serviceDetailContentTopPadding({ variant: "web", isXl: true })).toBe(12);
  });
});

describe("ServiceDetailScreen", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the loading state", () => {
    renderWithProviders(
      <ServiceDetailScreen serviceId="svc-1" variant="web" load={() => new Promise(() => {})} />,
      { locale: "es" },
    );

    expect(screen.getByTestId("service-detail-loading")).toBeTruthy();
  });

  it("shows the error state", async () => {
    renderWithProviders(
      <ServiceDetailScreen
        serviceId="svc-1"
        variant="web"
        load={async () => {
          throw new Error("network");
        }}
      />,
      { locale: "es" },
    );

    expect(await screen.findByTestId("service-detail-error")).toBeTruthy();
  });

  it("renders the loaded service", async () => {
    renderWithProviders(
      <ServiceDetailScreen serviceId="svc-1" variant="mobile" load={async () => DATA} />,
      { locale: "es" },
    );

    expect(await screen.findByText("Reparación de fugas")).toBeTruthy();
    expect(screen.getByTestId("service-detail")).toBeTruthy();
  });
});
