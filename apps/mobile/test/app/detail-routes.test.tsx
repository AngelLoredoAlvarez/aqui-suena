// @vitest-environment jsdom

import BusinessProductsRoute from "@aqui-suena/mobile/app/business/[id]/products";
import ProductScreen from "@aqui-suena/mobile/app/product/[id]";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn(), push: vi.fn() }));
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
    onBack,
    onOpenProduct,
  }: {
    businessId?: string;
    onBack?: () => void;
    onOpenProduct?: (id: string) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "business-products", "data-business": businessId },
      React.createElement("button", { type: "button", onClick: onBack }, "products-back"),
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenProduct?.("p1") },
        "products-product",
      ),
    ),
  ProductDetailScreen: ({ productId, onBack }: { productId?: string; onBack?: () => void }) =>
    React.createElement(
      "div",
      { "data-testid": "product-detail", "data-product": productId },
      React.createElement("button", { type: "button", onClick: onBack }, "product-back"),
    ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  navigation.params = {};
});

describe("BusinessProductsRoute", () => {
  it("renders the products list and opens a product", () => {
    navigation.params = { id: ["b1"] };

    render(<BusinessProductsRoute />);

    expect(screen.getByTestId("business-products").dataset.business).toBe("b1");

    fireEvent.click(screen.getByText("products-back"));
    expect(router.back).toHaveBeenCalled();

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
