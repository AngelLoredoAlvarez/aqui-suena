// @vitest-environment jsdom

import BusinessRegistrationDetailsRoute from "@aqui-suena/mobile/app/owner/register/details";
import BusinessRegistrationCategoryRoute from "@aqui-suena/mobile/app/owner/register/index";
import BusinessRegistrationSubcategoryRoute from "@aqui-suena/mobile/app/owner/register/subcategory";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }));
const params = vi.hoisted(() => ({ current: {} as Record<string, string> }));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => params.current,
}));

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessCategoryScreen: ({
    variant,
    onOpenSubcategory,
    onSubmit,
  }: {
    variant: string;
    onOpenSubcategory?: (category: "trades" | "professional") => void;
    onSubmit?: (value: { category: "food"; categoryOther: string | null }) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "category-screen", "data-variant": variant },
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenSubcategory?.("trades") },
        "open-subcategory",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenSubcategory?.("professional") },
        "open-professional",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onSubmit?.({ category: "food", categoryOther: null }) },
        "submit-category",
      ),
    ),
  BusinessSubcategoryScreen: ({
    variant,
    category,
    onSubmit,
  }: {
    variant: string;
    category: string;
    onSubmit?: (value: { subcategory: "electrician"; subcategoryOther: string | null }) => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "subcategory-screen", "data-variant": variant, "data-category": category },
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => onSubmit?.({ subcategory: "electrician", subcategoryOther: null }),
        },
        "submit-subcategory",
      ),
    ),
  BusinessDetailsScreen: ({ variant }: { variant: string }) =>
    React.createElement("div", { "data-testid": "details-screen", "data-variant": variant }),
  businessDetailsPath: (selection: Record<string, unknown>) =>
    `/owner/register/details?${new URLSearchParams(
      Object.entries(selection)
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([key, value]) => [key, String(value)]),
    ).toString()}`,
  businessSubcategoryPath: (category: string) => `/owner/register/subcategory?category=${category}`,
  parseBusinessClassificationParams: (value: Record<string, string | undefined>) => {
    let category: "professional" | "trades" | null = null;

    if (value.category === "professional") {
      category = "professional";
    } else if (value.category === "trades") {
      category = "trades";
    }

    return {
      category,
      subcategory: null,
      categoryOther: value.categoryOther ?? null,
      subcategoryOther: null,
    };
  },
}));

afterEach(() => {
  cleanup();
  router.push.mockClear();
});

describe("business registration mobile routes", () => {
  it("renders the category screen and navigates to subcategory or details", () => {
    render(<BusinessRegistrationCategoryRoute />);

    expect(screen.getByTestId("category-screen").getAttribute("data-variant")).toBe("mobile");

    fireEvent.click(screen.getByText("open-subcategory"));
    fireEvent.click(screen.getByText("open-professional"));
    fireEvent.click(screen.getByText("submit-category"));

    expect(router.push.mock.calls).toEqual([
      ["/owner/register/subcategory?category=trades"],
      ["/owner/register/subcategory?category=professional"],
      ["/owner/register/details?category=food"],
    ]);
  });

  it("renders the subcategory screen for both categories", () => {
    params.current = { category: "professional" };
    const { rerender } = render(<BusinessRegistrationSubcategoryRoute />);

    expect(screen.getByTestId("subcategory-screen").getAttribute("data-category")).toBe(
      "professional",
    );

    fireEvent.click(screen.getByText("submit-subcategory"));

    expect(router.push).toHaveBeenCalledWith(
      "/owner/register/details?category=professional&subcategory=electrician",
    );

    params.current = { category: "trades", categoryOther: "ignored" };
    rerender(<BusinessRegistrationSubcategoryRoute />);

    expect(screen.getByTestId("subcategory-screen").getAttribute("data-category")).toBe("trades");
  });

  it("falls back to trades when the query has no valid category", () => {
    params.current = {};
    render(<BusinessRegistrationSubcategoryRoute />);

    expect(screen.getByTestId("subcategory-screen").getAttribute("data-category")).toBe("trades");
  });

  it("renders the business details screen", () => {
    render(<BusinessRegistrationDetailsRoute />);

    expect(screen.getByTestId("details-screen").getAttribute("data-variant")).toBe("mobile");
  });
});
