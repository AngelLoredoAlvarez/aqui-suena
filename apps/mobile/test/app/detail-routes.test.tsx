// @vitest-environment jsdom

import BusinessProductsRoute from "@aqui-suena/mobile/app/business/[id]/products";
import BusinessServicesRoute from "@aqui-suena/mobile/app/business/[id]/services";
import ProductScreen from "@aqui-suena/mobile/app/product/[id]";
import ServiceScreen from "@aqui-suena/mobile/app/service/[id]";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn() }));
const navigation = vi.hoisted(() => ({
  params: {} as Record<string, unknown>,
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => navigation.params,
}));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  BusinessProductsScreen: ({
    businessId,
    onOpenProduct,
  }: {
    businessId?: string;
    onOpenProduct?: (id: string) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "business-products", "data-business": businessId },
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenProduct?.("p1") },
        "products-product",
      ),
    ),
  BusinessServicesScreen: ({
    businessId,
    onOpenService,
  }: {
    businessId?: string;
    onOpenService?: (id: string) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "business-services", "data-business": businessId },
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenService?.("s1") },
        "services-service",
      ),
    ),
  ProductDetailScreen: ({
    productId,
    variant,
    onBack,
  }: {
    productId?: string;
    variant?: string;
    onBack?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "product-detail", "data-product": productId, "data-variant": variant },
      React.createElement("button", { type: "button", onClick: onBack }, "product-back"),
    ),
  ServiceDetailScreen: ({
    serviceId,
    variant,
    onBack,
  }: {
    serviceId?: string;
    variant?: string;
    onBack?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "service-detail", "data-service": serviceId, "data-variant": variant },
      React.createElement("button", { type: "button", onClick: onBack }, "service-back"),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  router.replace.mockClear();
  navigation.params = {};
  vi.mocked(useWindowDimensions).mockReturnValue({
    width: 375,
    height: 812,
    scale: 1,
    fontScale: 1,
  });
});

describe("BusinessProductsRoute", () => {
  it("renders the products list and opens a product", () => {
    navigation.params = { id: ["b1"] };

    render(<BusinessProductsRoute />);

    expect(screen.getByTestId("business-products").dataset.business).toBe("b1");

    fireEvent.click(screen.getByText("products-product"));
    expect(router.push).toHaveBeenCalledWith("/product/p1");
  });

  it("accepts a single id param", () => {
    navigation.params = { id: "b2" };

    render(<BusinessProductsRoute />);

    expect(screen.getByTestId("business-products").dataset.business).toBe("b2");
  });

  it("treats an empty id array as missing", () => {
    navigation.params = { id: [] };

    render(<BusinessProductsRoute />);

    expect(screen.getByTestId("business-products").dataset.business).toBe("");
  });

  it("treats an absent id as missing", () => {
    navigation.params = {};

    render(<BusinessProductsRoute />);

    expect(screen.getByTestId("business-products").dataset.business).toBe("");
  });

  it("redirects to the business detail on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.params = { id: "b3" };

    render(<BusinessProductsRoute />);

    expect(router.replace).toHaveBeenCalledWith("/business/b3");
  });
});

describe("BusinessServicesRoute", () => {
  it("renders the services list and opens a service", () => {
    navigation.params = { id: ["b1"] };

    render(<BusinessServicesRoute />);

    expect(screen.getByTestId("business-services").dataset.business).toBe("b1");

    fireEvent.click(screen.getByText("services-service"));
    expect(router.push).toHaveBeenCalledWith("/service/s1");
  });

  it("accepts a single id param", () => {
    navigation.params = { id: "b2" };

    render(<BusinessServicesRoute />);

    expect(screen.getByTestId("business-services").dataset.business).toBe("b2");
  });

  it("treats empty and absent id params as missing", () => {
    navigation.params = { id: [] };
    render(<BusinessServicesRoute />);
    expect(screen.getByTestId("business-services").dataset.business).toBe("");
    cleanup();

    navigation.params = {};
    render(<BusinessServicesRoute />);
    expect(screen.getByTestId("business-services").dataset.business).toBe("");
  });

  it("redirects to the business detail on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.params = { id: "b3" };

    render(<BusinessServicesRoute />);

    expect(router.replace).toHaveBeenCalledWith("/business/b3");
  });
});

describe("ServiceScreen", () => {
  it("renders the service detail and goes back", () => {
    navigation.params = { id: ["s1"] };

    render(<ServiceScreen />);

    expect(screen.getByTestId("service-detail").dataset.service).toBe("s1");

    fireEvent.click(screen.getByText("service-back"));
    expect(router.back).toHaveBeenCalled();
  });

  it("accepts a single id param", () => {
    navigation.params = { id: "s2" };

    render(<ServiceScreen />);

    expect(screen.getByTestId("service-detail").dataset.service).toBe("s2");
  });

  it("uses the web variant on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.params = { id: "s3" };

    render(<ServiceScreen />);

    expect(screen.getByTestId("service-detail").dataset.variant).toBe("web");
  });

  it("treats an empty id array as missing", () => {
    navigation.params = { id: [] };

    render(<ServiceScreen />);

    expect(screen.getByTestId("service-detail").dataset.service).toBe("");
  });

  it("treats an absent id as missing", () => {
    navigation.params = {};

    render(<ServiceScreen />);

    expect(screen.getByTestId("service-detail").dataset.service).toBe("");
  });
});

describe("ProductScreen", () => {
  it("renders the product detail and goes back", () => {
    navigation.params = { id: ["p1"] };

    render(<ProductScreen />);

    expect(screen.getByTestId("product-detail").dataset.product).toBe("p1");

    fireEvent.click(screen.getByText("product-back"));
    expect(router.back).toHaveBeenCalled();
  });

  it("accepts a single id param", () => {
    navigation.params = { id: "p2" };

    render(<ProductScreen />);

    expect(screen.getByTestId("product-detail").dataset.product).toBe("p2");
  });

  it("uses the web variant on tablets", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 800,
      height: 1280,
      scale: 1,
      fontScale: 1,
    });
    navigation.params = { id: "p3" };

    render(<ProductScreen />);

    expect(screen.getByTestId("product-detail").dataset.variant).toBe("web");
  });

  it("treats an empty id array as missing", () => {
    navigation.params = { id: [] };

    render(<ProductScreen />);

    expect(screen.getByTestId("product-detail").dataset.product).toBe("");
  });

  it("treats an absent id as missing", () => {
    navigation.params = {};

    render(<ProductScreen />);

    expect(screen.getByTestId("product-detail").dataset.product).toBe("");
  });
});
