// @vitest-environment jsdom

import AssistantPage from "@aqui-suena/web/app/assistant/page";
import BusinessPage from "@aqui-suena/web/app/business/page";
import BusinessProductsPage from "@aqui-suena/web/app/business/products/page";
import BusinessServicesPage from "@aqui-suena/web/app/business/services/page";
import MenuPage from "@aqui-suena/web/app/menu/page";
import HomePage from "@aqui-suena/web/app/page";
import ProductPage from "@aqui-suena/web/app/product/page";
import ReportPage from "@aqui-suena/web/app/report/page";
import SearchPage from "@aqui-suena/web/app/search/page";
import ServicePage from "@aqui-suena/web/app/service/page";
import { act, createElement, type ReactElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  params: new URLSearchParams(),
}));

const responsive = vi.hoisted(() => ({
  state: { isWide: true, isDesktop: true, isCompact: false, ready: true },
}));

const api = vi.hoisted(() => ({
  fetchFlyer: vi.fn(),
  submitContentReport: vi.fn(),
  fetchSupportHistory: vi.fn(),
  recordSupportLinkClick: vi.fn(async () => {}),
  sendSupportChat: vi.fn(),
}));

const web = vi.hoisted(() => ({
  prepareSupportImage: vi.fn(async () => null),
  supportLinkPath: vi.fn(() => "/support-link"),
  readLandingPreviewManifest: vi.fn(),
  fetchLandingPreviewAd: vi.fn(),
}));

const screens = vi.hoisted(() => ({
  useAdsCarousel: vi.fn((): { data?: unknown; isPending: boolean } => ({
    data: [],
    isPending: false,
  })),
  useSupportChat: vi.fn(() => ({ messages: [] })),
  useMenuAuthActions: vi.fn(({ push }: { push: (path: string) => void }) => ({
    authenticated: true,
    onCreateAccount: () => push("/register"),
    onLogin: () => push("/login"),
    onMyBusinesses: () => push("/owner"),
    onSignOut: vi.fn(),
  })),
  record: { props: null as Record<string, unknown> | null },
}));

const brick = vi.hoisted(() => ({
  businessDetailsPath: vi.fn(() => "/details"),
  businessSubcategoryPath: vi.fn(() => "/subcategory"),
}));

let queryState: { data?: unknown } = { data: undefined };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => router.params,
}));

vi.mock("tamagui", () => {
  const host =
    (tag: string) =>
    ({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) =>
      createElement(tag, props, children);

  return { YStack: host("div"), XStack: host("div"), Text: host("span") };
});

vi.mock("@aqui-suena/config/breakpoints", () => ({
  CANVAS_PHONE: 480,
  CANVAS_WIDE: 1024,
  pageCanvasWidth: (isWide: boolean) => (isWide ? 1024 : 480),
}));

vi.mock("@aqui-suena/web/app/use-responsive", () => ({
  useResponsive: () => responsive.state,
}));

vi.mock("@aqui-suena/web/app/route-skeletons", () => {
  const skeleton = (name: string) => (props: Record<string, unknown>) =>
    createElement("div", { "data-testid": name, "data-prefix": props.testIDPrefix ?? "" });

  return {
    BusinessDetailRouteSkeleton: skeleton("business-skeleton"),
    CatalogDetailRouteSkeleton: skeleton("catalog-skeleton"),
    AssistantRouteSkeleton: skeleton("assistant-skeleton"),
  };
});

vi.mock("@aqui-suena/web/app/support-image", () => ({
  prepareSupportImage: web.prepareSupportImage,
}));
vi.mock("@aqui-suena/web/app/support-routes", () => ({
  supportLinkPath: web.supportLinkPath,
}));

vi.mock("@aqui-suena/web/app/landing-preview", () => ({
  readLandingPreviewManifest: web.readLandingPreviewManifest,
  fetchLandingPreviewAd: web.fetchLandingPreviewAd,
}));

vi.mock("@aqui-suena/web/app/home-client", () => ({
  HomeClient: (props: Record<string, unknown>) =>
    createElement("div", {
      "data-testid": "home-client",
      "data-initial-ads": String(props.initialAds !== undefined),
    }),
}));

vi.mock("@aqui-suena/api/client/directory", () => ({ fetchFlyer: api.fetchFlyer }));
vi.mock("@aqui-suena/api/client/reports", () => ({ submitContentReport: api.submitContentReport }));
vi.mock("@aqui-suena/api/client/support-chat", () => ({
  fetchSupportHistory: api.fetchSupportHistory,
  recordSupportLinkClick: api.recordSupportLinkClick,
  sendSupportChat: api.sendSupportChat,
}));

vi.mock("@aqui-suena/ui/ads-carousel", () => ({ useAdsCarousel: screens.useAdsCarousel }));

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: Record<string, unknown>) => {
    if (options.enabled !== false && typeof options.queryFn === "function") {
      void (options.queryFn as () => unknown)();
    }

    return { data: queryState.data, isPending: false, isError: false };
  },
}));

vi.mock("@aqui-suena/ui/menu/use-menu-auth-actions", () => ({
  useMenuAuthActions: screens.useMenuAuthActions,
}));

vi.mock("@aqui-suena/ui/menu/components/menu-screen", () => ({
  MenuScreen: (props: Record<string, unknown>) =>
    createElement(
      "div",
      { "data-testid": "menu-screen", "data-authenticated": String(props.authenticated) },
      createElement(
        "button",
        { type: "button", onClick: () => (props.onReport as () => void)() },
        "report",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => (props.onMyBusinesses as () => void)() },
        "businesses",
      ),
    ),
}));

vi.mock("@aqui-suena/ui", () => {
  const screen = (name: string) => (props: Record<string, unknown>) => {
    screens.record.props = props;

    return createElement(
      "div",
      {
        "data-testid": name,
        "data-variant": String(props.variant ?? ""),
        "data-id": String(props.businessId ?? props.productId ?? props.serviceId ?? ""),
      },
      createElement(
        "button",
        { type: "button", onClick: () => (props.onBack as (() => void) | undefined)?.() },
        "back",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => (props.onOpenProduct as ((id: string) => void) | undefined)?.("p-1"),
        },
        "open-product",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => (props.onOpenService as ((id: string) => void) | undefined)?.("s-1"),
        },
        "open-service",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => (props.onOpenProducts as (() => void) | undefined)?.() },
        "open-products",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => (props.onOpenServices as (() => void) | undefined)?.() },
        "open-services",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => (props.onReport as (() => void) | undefined)?.() },
        "report-target",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => (props.onClose as (() => void) | undefined)?.() },
        "close",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            (props.onSelectBusiness as ((item: unknown) => void) | undefined)?.({
              id: "biz-9",
              toString: () => "biz-9",
            }),
        },
        "select-business",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            (props.onOpenLink as ((link: unknown) => void) | undefined)?.({
              kind: "business",
              businessId: "biz-1",
              channel: "directory",
            }),
        },
        "open-link",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () =>
            (props.onOpenLink as ((link: unknown) => void) | undefined)?.({
              kind: "business",
              businessId: "biz-2",
              channel: "directory",
              mediaId: "med-1",
            }),
        },
        "open-link-media",
      ),
      createElement(
        "button",
        {
          type: "button",
          onClick: () => void (props.pickImage as (() => Promise<unknown>) | undefined)?.(),
        },
        "pick-image",
      ),
    );
  };

  return {
    useLocale: () => ({
      locale: "es" as const,
      dictionary: new Proxy(
        {},
        { get: (_target, key) => (typeof key === "string" ? key : undefined) },
      ),
      onChange: () => {},
    }),
    MobileSearchScreen: screen("search-screen"),
    BusinessDetailScreen: screen("business-detail-screen"),
    ProductDetailScreen: screen("product-detail-screen"),
    ServiceDetailScreen: screen("service-detail-screen"),
    ReportContentScreen: (props: Record<string, unknown>) =>
      createElement(
        "div",
        { "data-testid": "report-screen", "data-target": JSON.stringify(props.target ?? null) },
        createElement(
          "button",
          { type: "button", onClick: () => (props.onBack as () => void)() },
          "back",
        ),
        createElement(
          "button",
          { type: "button", onClick: () => (props.onSubmitted as () => void)() },
          "submitted",
        ),
      ),
    BusinessProductsLoading: () => createElement("div", { "data-testid": "products-loading" }),
    BusinessServicesLoading: () => createElement("div", { "data-testid": "services-loading" }),
    BusinessProductsScreen: screen("products-screen"),
    BusinessServicesScreen: screen("services-screen"),
    FlyerLightbox: (props: Record<string, unknown>) =>
      createElement(
        "div",
        { "data-testid": "flyer-lightbox", "data-item": JSON.stringify(props.item) },
        createElement(
          "button",
          { type: "button", onClick: () => (props.onClose as () => void)() },
          "close-lightbox",
        ),
      ),
    reportContentRoute: (target: { targetType: string; targetId: string }) =>
      `/report?targetType=${target.targetType}&targetId=${target.targetId}`,
    parseReportTarget: (type: string | null, id: string | null) =>
      type === null || id === null ? null : { targetType: type, targetId: id },
    SupportChatScreen: screen("support-chat-screen"),
    SupportChatPanel: screen("support-chat-panel"),
    LandingSidebar: screen("landing-sidebar"),
    PersistentPlayer: () => createElement("div", { "data-testid": "persistent-player" }),
    PlayerDockLayout: ({ children, player }: { children?: ReactNode; player?: ReactNode }) =>
      createElement("div", { "data-testid": "player-dock-layout" }, children, player),
    createSyncSupportCredentialStore: () => ({
      load: async () => null,
      save: async () => {},
      clear: async () => {},
    }),
    useSupportChat: screens.useSupportChat,
  };
});

vi.mock("@aqui-suena/ui/business-registration", () => ({
  businessDetailsPath: brick.businessDetailsPath,
  businessSubcategoryPath: brick.businessSubcategoryPath,
}));

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderComponent(element: ReactElement): void {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });
}

function node(testID: string): HTMLElement | null {
  return container?.querySelector<HTMLElement>(`[data-testid="${testID}"]`) ?? null;
}

function button(label: string): HTMLElement {
  const found = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(found).not.toBeUndefined();

  return found as HTMLElement;
}

async function click(label: string): Promise<void> {
  await act(async () => {
    button(label).click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function clickAll(label: string): Promise<void> {
  const buttons = Array.from(container?.querySelectorAll("button") ?? []).filter(
    (candidate) => candidate.textContent === label,
  );

  expect(buttons.length).toBeGreaterThan(0);

  await act(async () => {
    for (const buttonNode of buttons) buttonNode.click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

function text(): string {
  return container?.textContent ?? "";
}

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
  router.back.mockReset();
  router.params = new URLSearchParams();
  responsive.state = { isWide: true, isDesktop: true, isCompact: false, ready: true };
  screens.record.props = null;
  screens.useAdsCarousel.mockReturnValue({ data: [], isPending: false });
  queryState = { data: undefined };
  api.fetchFlyer.mockReset().mockResolvedValue({ id: "f-1", url: "https://img/f.jpg" });
  api.recordSupportLinkClick.mockReset().mockResolvedValue(undefined);
  web.readLandingPreviewManifest.mockReset();
  web.fetchLandingPreviewAd.mockReset();
});

afterEach(() => {
  if (root !== null) {
    act(() => {
      root?.unmount();
    });
    root = null;
  }
  container?.remove();
  container = null;
});

describe("SearchPage", () => {
  it("navigates to the selected business", async () => {
    renderComponent(<SearchPage />);

    expect(node("search-screen")).not.toBeNull();

    await click("select-business");

    expect(router.push).toHaveBeenCalledWith("/business?id=biz-9");
  });
});

describe("ProductPage", () => {
  it("shows the not-found copy without an id", () => {
    renderComponent(<ProductPage />);

    expect(text()).toContain("productNotFound");
  });

  it("shows the catalog skeleton until the layout is ready", () => {
    router.params = new URLSearchParams("id=p-1");
    responsive.state = { ...responsive.state, ready: false };

    renderComponent(<ProductPage />);

    expect(node("catalog-skeleton")?.dataset.prefix).toBe("product-detail");
  });

  it("renders the product detail on wide viewports and navigates back", async () => {
    router.params = new URLSearchParams("id=p-1");

    renderComponent(<ProductPage />);

    expect(node("product-detail-screen")?.dataset.id).toBe("p-1");
    expect(node("product-detail-screen")?.dataset.variant).toBe("web");

    await click("back");

    expect(router.back).toHaveBeenCalled();
  });

  it("uses the mobile variant on compact viewports", () => {
    router.params = new URLSearchParams("id=p-1");
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<ProductPage />);

    expect(node("product-detail-screen")?.dataset.variant).toBe("mobile");
  });
});

describe("ServicePage", () => {
  it("shows the not-found copy, skeleton and detail variants", async () => {
    renderComponent(<ServicePage />);
    expect(text()).toContain("serviceNotFound");

    act(() => root?.unmount());
    container?.remove();
    router.params = new URLSearchParams("id=s-1");
    responsive.state = { ...responsive.state, ready: false };
    renderComponent(<ServicePage />);
    expect(node("catalog-skeleton")?.dataset.prefix).toBe("service-detail");

    act(() => root?.unmount());
    container?.remove();
    responsive.state = { isWide: true, isDesktop: true, isCompact: false, ready: true };
    renderComponent(<ServicePage />);
    expect(node("service-detail-screen")?.dataset.variant).toBe("web");

    await click("back");
    expect(router.back).toHaveBeenCalled();
  });

  it("renders the mobile variant on compact viewports", () => {
    router.params = new URLSearchParams("id=s-1");
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<ServicePage />);

    expect(node("service-detail-screen")?.dataset.variant).toBe("mobile");
  });
});

describe("BusinessPage", () => {
  it("shows the not-found copy without an id", () => {
    renderComponent(<BusinessPage />);

    expect(text()).toContain("businessNotFound");
  });

  it("shows the route skeleton until the layout is ready", () => {
    router.params = new URLSearchParams("id=b-1");
    responsive.state = { ...responsive.state, ready: false };

    renderComponent(<BusinessPage />);

    expect(node("business-skeleton")).not.toBeNull();
  });

  it("wires the detail callbacks and the flyer lightbox", async () => {
    router.params = new URLSearchParams("id=b-1&flyer=f-1");
    queryState = { data: { id: "f-1", url: "https://img/f.jpg" } };

    renderComponent(<BusinessPage />);

    expect(api.fetchFlyer).toHaveBeenCalledWith("f-1");
    expect(node("flyer-lightbox")?.dataset.item).toContain("https://img/f.jpg");

    await click("open-product");
    await click("open-service");
    await click("open-products");
    await click("open-services");
    await click("report-target");
    await click("close-lightbox");
    await click("back");

    expect(router.push).toHaveBeenCalledWith("/product?id=p-1");
    expect(router.push).toHaveBeenCalledWith("/service?id=s-1");
    expect(router.push).toHaveBeenCalledWith("/business/products?id=b-1");
    expect(router.push).toHaveBeenCalledWith("/business/services?id=b-1");
    expect(router.push).toHaveBeenCalledWith("/report?targetType=business&targetId=b-1");
    expect(router.replace).toHaveBeenCalledWith("/business?id=b-1");
    expect(router.back).toHaveBeenCalled();
  });

  it("renders the mobile detail variant and handles a missing flyer query", async () => {
    router.params = new URLSearchParams("id=b-1");
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<BusinessPage />);

    expect(node("business-detail-screen")?.dataset.variant).toBe("mobile");
    expect(api.fetchFlyer).not.toHaveBeenCalled();
    expect(node("flyer-lightbox")?.dataset.item).toBe("null");

    await click("back");

    expect(router.back).toHaveBeenCalled();
  });

  it("omits the lightbox item while the flyer has no url", () => {
    router.params = new URLSearchParams("id=b-1&flyer=f-1");
    queryState = { data: { id: "f-1", url: null } };

    renderComponent(<BusinessPage />);

    expect(node("flyer-lightbox")?.dataset.item).toBe("null");
  });
});

describe("ReportPage", () => {
  it("renders a placeholder until the layout is ready", () => {
    responsive.state = { ...responsive.state, ready: false };

    renderComponent(<ReportPage />);

    expect(node("report-screen")).toBeNull();
  });

  it("renders the mobile variant on compact viewports", () => {
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<ReportPage />);

    expect(node("report-screen")).not.toBeNull();
    expect(screens.record.props).toBeNull();
  });

  it("passes the parsed target and routes back after submit", async () => {
    router.params = new URLSearchParams("targetType=business&targetId=b-1");

    renderComponent(<ReportPage />);

    expect(node("report-screen")?.dataset.target).toContain("b-1");

    await click("back");
    await click("submitted");

    expect(router.back).toHaveBeenCalledTimes(2);
    expect(screens.record.props).toBeNull();
  });
});

describe("MenuPage", () => {
  it("renders the menu and wires auth actions plus the report route", async () => {
    renderComponent(<MenuPage />);

    expect(node("menu-screen")?.dataset.authenticated).toBe("true");

    await click("businesses");
    await click("report");

    expect(router.push).toHaveBeenCalledWith("/owner");
    expect(router.push).toHaveBeenCalledWith("/report");
  });
});

describe("BusinessProductsPage", () => {
  it("shows the not-found copy and the loading skeleton", () => {
    renderComponent(<BusinessProductsPage />);
    expect(text()).toContain("businessNotFound");

    act(() => root?.unmount());
    container?.remove();
    router.params = new URLSearchParams("id=b-1");
    responsive.state = { ...responsive.state, ready: false };
    renderComponent(<BusinessProductsPage />);
    expect(node("products-loading")).not.toBeNull();
  });

  it("redirects wide viewports back to the business detail", async () => {
    router.params = new URLSearchParams("id=b-1");

    renderComponent(<BusinessProductsPage />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(router.replace).toHaveBeenCalledWith("/business?id=b-1");
    expect(node("products-screen")).toBeNull();
  });

  it("renders the products screen on compact viewports and opens a product", async () => {
    router.params = new URLSearchParams("id=b-1");
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<BusinessProductsPage />);

    expect(node("products-screen")?.dataset.id).toBe("b-1");

    await click("open-product");

    expect(router.push).toHaveBeenCalledWith("/product?id=p-1");
  });
});

describe("BusinessServicesPage", () => {
  it("redirects wide viewports and renders the services screen when compact", async () => {
    router.params = new URLSearchParams("id=b-1");

    renderComponent(<BusinessServicesPage />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(router.replace).toHaveBeenCalledWith("/business?id=b-1");

    act(() => root?.unmount());
    container?.remove();
    router.replace.mockReset();
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };
    renderComponent(<BusinessServicesPage />);

    expect(node("services-screen")?.dataset.id).toBe("b-1");

    await click("open-service");

    expect(router.push).toHaveBeenCalledWith("/service?id=s-1");
  });

  it("shows the loading skeleton while not ready", () => {
    router.params = new URLSearchParams("id=b-1");
    responsive.state = { ...responsive.state, ready: false };

    renderComponent(<BusinessServicesPage />);

    expect(node("services-loading")).not.toBeNull();
  });

  it("reports a missing business when the id parameter is absent", () => {
    router.params = new URLSearchParams();

    renderComponent(<BusinessServicesPage />);

    expect(node("services-screen")).toBeNull();
    expect(container?.textContent).toContain("businessNotFound");
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe("AssistantPage", () => {
  it("shows the route skeleton while not ready", () => {
    responsive.state = { ...responsive.state, ready: false };

    renderComponent(<AssistantPage />);

    expect(node("assistant-skeleton")).not.toBeNull();
  });

  it("renders the compact chat screen and wires navigation plus link tracking", async () => {
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<AssistantPage />);

    expect(node("support-chat-screen")).not.toBeNull();

    await click("open-link");
    await click("close");
    await click("select-business");

    expect(api.recordSupportLinkClick).toHaveBeenCalledWith({
      businessId: "biz-1",
      channel: "directory",
    });
    expect(web.supportLinkPath).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/support-link");
    expect(router.push).toHaveBeenCalledWith("/");
    expect(router.push).toHaveBeenCalledWith("/business?id=biz-9");
  });

  it("renders the wide panel with the landing sidebar", () => {
    renderComponent(<AssistantPage />);

    expect(node("player-dock-layout")).not.toBeNull();
    expect(node("landing-sidebar")).not.toBeNull();
    expect(node("support-chat-panel")).not.toBeNull();
  });

  it("renders the tablet panel with default ads and wires sidebar and panel callbacks", async () => {
    responsive.state = { isWide: true, isDesktop: false, isCompact: false, ready: true };
    screens.useAdsCarousel.mockReturnValue({ data: undefined, isPending: true });

    renderComponent(<AssistantPage />);

    expect(node("landing-sidebar")).not.toBeNull();
    expect(node("support-chat-panel")).not.toBeNull();

    await clickAll("select-business");
    await clickAll("close");

    expect(router.push).toHaveBeenCalledWith("/business?id=biz-9");
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("records the media id when a link carries one", async () => {
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };

    renderComponent(<AssistantPage />);

    await click("open-link-media");

    expect(api.recordSupportLinkClick).toHaveBeenCalledWith({
      businessId: "biz-2",
      channel: "directory",
      mediaId: "med-1",
    });
  });

  it("still navigates to the link when the click cannot be recorded", async () => {
    responsive.state = { isWide: false, isDesktop: false, isCompact: true, ready: true };
    api.recordSupportLinkClick.mockRejectedValueOnce(new Error("offline"));

    renderComponent(<AssistantPage />);

    await click("open-link");

    expect(router.push).toHaveBeenCalledWith("/support-link");
  });

  it("resolves null when the image input has a selected file", async () => {
    renderComponent(<AssistantPage />);

    const pickImage = () => screens.record.props?.pickImage as () => Promise<unknown>;
    const input = container?.querySelector<HTMLInputElement>('input[type="file"]');
    const file = new File(["bytes"], "photo.png", { type: "image/png" });

    Object.defineProperty(input, "files", { value: [file], configurable: true });
    const pending = pickImage()();

    await act(async () => {
      input?.dispatchEvent(new Event("change"));
    });

    await expect(pending).resolves.toBeNull();
    expect(web.prepareSupportImage).toHaveBeenCalledWith(file);
  });

  it("rejects when the image preparation fails", async () => {
    web.prepareSupportImage.mockRejectedValueOnce(new Error("too large"));
    renderComponent(<AssistantPage />);

    const pickImage = () => screens.record.props?.pickImage as () => Promise<unknown>;
    const input = container?.querySelector<HTMLInputElement>('input[type="file"]');
    const file = new File(["bytes"], "photo.png", { type: "image/png" });

    Object.defineProperty(input, "files", { value: [file], configurable: true });
    const pending = pickImage()();
    const rejection = expect(pending).rejects.toThrow("too large");

    await act(async () => {
      input?.dispatchEvent(new Event("change"));
    });

    await rejection;
  });

  it("resolves null when the image picker runs after the input unmounted", async () => {
    renderComponent(<AssistantPage />);

    const pickImage = screens.record.props?.pickImage as () => Promise<unknown>;

    act(() => {
      root?.unmount();
    });
    root = null;

    await expect(pickImage()).resolves.toBeNull();
  });

  it("resolves the image picker with no selected file", async () => {
    renderComponent(<AssistantPage />);

    const pickImage = () => screens.record.props?.pickImage as () => Promise<unknown>;
    const input = container?.querySelector<HTMLInputElement>('input[type="file"]');

    expect(input).not.toBeNull();

    const pending = pickImage()();

    await act(async () => {
      input?.dispatchEvent(new Event("change"));
    });

    await expect(pending).resolves.toBeNull();
  });
});

describe("HomePage", () => {
  it("prefers the build-time manifest for the preview and initial ads", async () => {
    const initialAds = [{ id: "ad-1" }];
    web.readLandingPreviewManifest.mockReturnValue({
      imageUrl: "/preview.webp",
      alt: "Ad",
      initialAds,
    });

    const element = await HomePage();

    expect(element.props.previewAd).toEqual({
      imageUrl: "/preview.webp",
      alt: "Ad",
      initialAds,
    });
    expect(element.props.initialAds).toEqual(initialAds);
    expect(web.fetchLandingPreviewAd).not.toHaveBeenCalled();
  });

  it("falls back to fetching the preview ad without a manifest", async () => {
    web.readLandingPreviewManifest.mockReturnValue(null);
    web.fetchLandingPreviewAd.mockResolvedValue({ imageUrl: "/fetched.webp", alt: "Ad" });

    const element = await HomePage();

    expect(web.fetchLandingPreviewAd).toHaveBeenCalledWith(process.env.NEXT_PUBLIC_API_BASE_URL);
    expect(element.props.previewAd).toEqual({ imageUrl: "/fetched.webp", alt: "Ad" });
    expect(element.props.initialAds).toBeUndefined();
  });

  it("leaves the preview undefined when nothing resolves", async () => {
    web.readLandingPreviewManifest.mockReturnValue(null);
    web.fetchLandingPreviewAd.mockResolvedValue(null);

    const element = await HomePage();

    expect(element.props.previewAd).toBeUndefined();
  });
});
