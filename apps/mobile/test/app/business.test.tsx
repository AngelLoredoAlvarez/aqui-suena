// @vitest-environment jsdom

import BusinessScreen from "@aqui-suena/mobile/app/business/[id]";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { useWindowDimensions } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  back: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}));
const navigation = vi.hoisted(() => ({
  params: {} as Record<string, unknown>,
}));
const query = vi.hoisted(() => ({
  last: null as null | {
    queryKey: unknown;
    enabled: boolean;
    queryFn: () => Promise<unknown>;
  },
  state: { data: undefined as unknown },
}));
const flyers = vi.hoisted(() => ({
  fetch: vi.fn(async () => ({ id: "f1", url: "http://img" })),
}));

vi.mock("expo-router", () => ({
  useRouter: () => router,
  useLocalSearchParams: () => navigation.params,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: { queryKey: unknown; enabled: boolean; queryFn: () => Promise<unknown> }) => {
    query.last = options;
    return query.state;
  },
}));

vi.mock("@aqui-suena/api/client/directory", () => ({ fetchFlyer: flyers.fetch }));

vi.mock("tamagui", () => ({
  YStack: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("div", null, children),
}));

vi.mock("@aqui-suena/ui", () => ({
  useLocale: () => ({ dictionary: { linkKindFlyer: "Flyer" } }),
  reportContentRoute: ({ targetType, targetId }: { targetType: string; targetId: string }) =>
    `/report?targetType=${targetType}&targetId=${targetId}`,
  BusinessDetailScreen: ({
    variant,
    onBack,
    onOpenProduct,
    onOpenProducts,
    onOpenServices,
    onOpenService,
    onReport,
  }: {
    variant?: string;
    onBack?: () => void;
    onOpenProduct?: (id: string) => void;
    onOpenProducts?: () => void;
    onOpenServices?: () => void;
    onOpenService?: (id: string) => void;
    onReport?: () => void;
  }) =>
    React.createElement(
      "div",
      { "data-testid": "business-detail", "data-variant": variant },
      React.createElement("button", { type: "button", onClick: onBack }, "back"),
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenProduct?.("p1") },
        "product",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenService?.("s1") },
        "service",
      ),
      React.createElement("button", { type: "button", onClick: onOpenProducts }, "products"),
      React.createElement("button", { type: "button", onClick: onOpenServices }, "services"),
      React.createElement("button", { type: "button", onClick: onReport }, "report"),
    ),
  FlyerLightbox: ({ item, onClose }: { item: unknown; onClose?: () => void }) =>
    item === null
      ? null
      : React.createElement(
          "button",
          { "data-testid": "flyer", type: "button", onClick: onClose },
          "flyer",
        ),
}));

afterEach(cleanup);

beforeEach(() => {
  router.back.mockClear();
  router.push.mockClear();
  router.replace.mockClear();
  flyers.fetch.mockClear();
  query.last = null;
  navigation.params = {};
  query.state = { data: undefined };
  vi.mocked(useWindowDimensions).mockReturnValue({
    width: 375,
    height: 812,
    scale: 1,
    fontScale: 1,
  });
});

describe("BusinessScreen", () => {
  it("loads the flyer and opens the detail actions", async () => {
    navigation.params = { id: ["abc"], flyer: ["f1"] };
    query.state = { data: { id: "f1", url: "http://img" } };

    render(<BusinessScreen />);

    expect(query.last?.queryKey).toEqual(["flyer", "f1"]);
    expect(query.last?.enabled).toBe(true);
    await expect(query.last?.queryFn()).resolves.toEqual({
      id: "f1",
      url: "http://img",
    });
    expect(flyers.fetch).toHaveBeenCalledWith("f1");

    fireEvent.click(screen.getByText("back"));
    expect(router.back).toHaveBeenCalled();

    fireEvent.click(screen.getByText("product"));
    expect(router.push).toHaveBeenCalledWith("/product/p1");

    fireEvent.click(screen.getByText("service"));
    expect(router.push).toHaveBeenCalledWith("/service/s1");

    fireEvent.click(screen.getByText("products"));
    expect(router.push).toHaveBeenCalledWith("/business/abc/products");

    fireEvent.click(screen.getByText("services"));
    expect(router.push).toHaveBeenCalledWith("/business/abc/services");

    fireEvent.click(screen.getByTestId("flyer"));
    expect(router.replace).toHaveBeenCalledWith("/business/abc");

    fireEvent.click(screen.getByText("report"));
    expect(router.push).toHaveBeenCalledWith("/report?targetType=business&targetId=abc");
  });

  it("uses the wide layout on tablet widths", () => {
    vi.mocked(useWindowDimensions).mockReturnValue({
      width: 1024,
      height: 768,
      scale: 1,
      fontScale: 1,
    });
    navigation.params = { id: "abc" };

    render(<BusinessScreen />);

    expect(screen.getByTestId("business-detail").getAttribute("data-variant")).toBe("web");
  });

  it("skips the flyer query without a flyer param", () => {
    navigation.params = { id: "abc" };

    render(<BusinessScreen />);

    expect(query.last?.enabled).toBe(false);
    expect(screen.queryByTestId("flyer")).toBeNull();
  });

  it("hides the lightbox when the flyer has no url", () => {
    navigation.params = { id: "abc", flyer: "f1" };
    query.state = { data: { id: "f1", url: null } };

    render(<BusinessScreen />);

    expect(query.last?.enabled).toBe(true);
    expect(screen.queryByTestId("flyer")).toBeNull();
  });

  it("treats empty route params as missing", () => {
    navigation.params = { id: [], flyer: [] };

    render(<BusinessScreen />);

    expect(query.last?.queryKey).toEqual(["flyer", ""]);
    expect(query.last?.enabled).toBe(false);
    expect(screen.queryByTestId("flyer")).toBeNull();
  });

  it("treats absent route params as missing", () => {
    navigation.params = {};

    render(<BusinessScreen />);

    expect(query.last?.queryKey).toEqual(["flyer", ""]);
    expect(query.last?.enabled).toBe(false);
  });
});
