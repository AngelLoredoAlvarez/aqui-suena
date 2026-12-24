// @vitest-environment jsdom

import { BusinessDetailLoading } from "@aqui-suena/ui/business-detail/components/business-detail-screen";
import { ProductDetailLoading } from "@aqui-suena/ui/product-detail/components/product-detail-screen";
import { ServiceDetailLoading } from "@aqui-suena/ui/service-detail/components/service-detail-screen";
import { renderWithProviders } from "@aqui-suena/ui/test-utils";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("tamagui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("tamagui")>();

  return { ...actual, isWeb: false };
});

afterEach(cleanup);

describe("detail skeletons on native", () => {
  it.each(["mobile", "web"] as const)(
    "renders the business detail skeleton in the %s variant",
    (variant) => {
      renderWithProviders(<BusinessDetailLoading variant={variant} />, { locale: "es" });

      expect(screen.getByTestId("business-detail-loading")).toBeTruthy();
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    },
  );

  it.each(["mobile", "web"] as const)(
    "renders the product detail skeleton in the %s variant",
    (variant) => {
      renderWithProviders(<ProductDetailLoading variant={variant} />, { locale: "es" });

      expect(screen.getByTestId("product-detail-loading")).toBeTruthy();
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    },
  );

  it.each(["mobile", "web"] as const)(
    "renders the service detail skeleton in the %s variant",
    (variant) => {
      renderWithProviders(<ServiceDetailLoading variant={variant} />, { locale: "es" });

      expect(screen.getByTestId("service-detail-loading")).toBeTruthy();
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    },
  );
});
