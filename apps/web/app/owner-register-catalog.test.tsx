// @vitest-environment jsdom

import BusinessProductFormPage from "@aqui-suena/web/app/owner/register/products/form/page";
import BusinessRegistrationProductsPage from "@aqui-suena/web/app/owner/register/products/page";
import BusinessRegistrationServicesPage from "@aqui-suena/web/app/owner/register/services/page";
import BusinessRegistrationServiceWorksPage from "@aqui-suena/web/app/owner/register/services/works/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  guard: null as string | null,
  search: new URLSearchParams(),
  variant: "web" as "mobile" | "tablet" | "web",
}));

const media = vi.hoisted(() => ({
  pickBusinessImage: vi.fn(async (_input: HTMLInputElement | null) => ({
    uri: "data:image/webp;base64,PHOTO",
    mimeType: "image/webp",
  })),
}));

const state = vi.hoisted(() => ({
  ready: true,
  draft: undefined as unknown,
  updateCatalog: vi.fn(),
}));

const PRODUCT = {
  id: "product-1",
  name: "Cuernito",
  priceCents: 4000,
  description: "Horneado",
  ingredients: [],
  allergens: [],
  partCode: "",
  brand: "",
  condition: null,
  warranty: "",
  compatibility: [],
  ownsMedia: true,
};

const EMPTY_CATALOG = {
  products: [],
  services: [],
  workEntries: [],
  workPhotos: { ownsMedia: false },
};

function completeDraft({
  category = "food",
  planId = "commerce",
  catalog = EMPTY_CATALOG,
}: {
  category?: string;
  planId?: string | null;
  catalog?: unknown;
} = {}) {
  let subcategory: string | null = null;

  if (category === "professional") {
    subcategory = "lawyer";
  } else if (category === "trades") {
    subcategory = "electrician";
  }

  return {
    classification: {
      category,
      subcategory,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: {
      name: "Casa Rosa",
      phone: "4871078749",
      phoneCountry: "MX",
      whatsapp: "",
      whatsappCountry: "MX",
      address: "Calle Hidalgo 214",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free",
      deliveryConditions: [],
      deliveryConditionOther: "",
      ownsMedia: true,
      offersEmergency24h: false,
      offers24hService: false,
    },
    plan: { planId, billingPeriod: "annual" },
    flyer: { ownsMedia: false },
    catalog,
  };
}

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  useSearchParams: () => nav.search,
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: string) => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children(nav.variant)),
}));

vi.mock("@aqui-suena/web/app/business-media", () => media);

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => ({
    ready: state.ready,
    draft: state.draft,
    updateCatalog: state.updateCatalog,
  }),
}));

vi.mock("@aqui-suena/ui/business-registration", () => {
  const routes = {
    category: "/owner/register",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
    flyer: "/owner/register/flyer",
    products: "/owner/register/products",
    productForm: "/owner/register/products/form",
    services: "/owner/register/services",
    serviceWorks: "/owner/register/services/works",
    publish: "/owner/register/publish",
  };

  const upsertBusinessProduct = (products: readonly { id: string }[], product: { id: string }) =>
    products.some((current) => current.id === product.id)
      ? products.map((current) => (current.id === product.id ? product : current))
      : [...products, product];

  return {
    EMPTY_BUSINESS_CLASSIFICATION: {
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    createEmptyBusinessCatalog: () => EMPTY_CATALOG,
    businessRegistrationRoutes: routes,
    businessRegistrationCatalogRootPath: (kind: string) =>
      kind === "products" ? routes.products : routes.services,
    businessProductFormPath: (id?: string | null) =>
      id ? `/owner/register/products/form?id=${encodeURIComponent(id)}` : routes.productForm,
    businessRegistrationCatalogKind: ({
      classification,
      plan,
    }: {
      classification: { category: string | null };
      plan?: { planId: string | null };
    }) => {
      if (plan?.planId === "commerce") {
        return "products";
      }

      if (plan?.planId === "trades") {
        return classification.category === "professional" ? "professional-services" : "services";
      }

      return null;
    },
    businessRegistrationCatalogRouteGuard: () => nav.guard,
    businessPlanQuotas: (plan?: { planId?: string | null }) => {
      if (plan?.planId === "commerce") {
        return {
          products: 50,
          services: 30,
          workEntries: 10,
          workEntriesPerService: 3,
          photosPerProduct: 3,
          workPhotosPerEntry: 3,
          photosPerService: 3,
        };
      }

      if (plan?.planId === "trades") {
        return {
          products: 0,
          services: 30,
          workEntries: 90,
          workEntriesPerService: 3,
          photosPerProduct: 0,
          workPhotosPerEntry: 3,
          photosPerService: 3,
        };
      }

      return {
        products: 0,
        services: 0,
        workEntries: 0,
        workEntriesPerService: 0,
        photosPerProduct: 0,
        workPhotosPerEntry: 0,
        photosPerService: 0,
      };
    },
    useBusinessRegistrationSpotTab: () => false,
    businessRegistrationStepTabs: () => [
      {
        id: "catalog",
        target: "/owner/register/products",
        enabled: true,
        current: false,
        completed: false,
      },
    ],
    upsertBusinessProduct,
    removeBusinessProduct: (products: readonly { id: string }[], id: string) =>
      products.filter((current) => current.id !== id),
    BusinessProductsScreen: ({
      variant,
      products,
      quota,
      tabs,
      onAdd,
      onEdit,
      onPublish,
      onSelectStep,
    }: {
      variant: string;
      products: readonly { id: string }[];
      quota: number;
      tabs?: readonly { id: string; target: string }[];
      onAdd?: () => void;
      onEdit?: (id: string) => void;
      onPublish?: () => void;
      onSelectStep?: (tab: { id: string; target: string }) => void;
    }) =>
      createElement(
        "div",
        {
          "data-testid": "products-screen",
          "data-variant": variant,
          "data-quota": String(quota),
          "data-ids": products.map((product) => product.id).join(","),
        },
        createElement("button", { type: "button", onClick: () => onAdd?.() }, "add-product"),
        createElement(
          "button",
          { type: "button", onClick: () => onEdit?.("product-1") },
          "edit-product",
        ),
        createElement(
          "button",
          { type: "button", onClick: () => onPublish?.() },
          "publish-products",
        ),
        createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const tab = tabs?.[0];

              if (tab !== undefined) {
                onSelectStep?.(tab);
              }
            },
          },
          "select-catalog-tab",
        ),
      ),
    BusinessProductFormScreen: ({
      variant,
      category,
      planId,
      initialProduct,
      onPickPhoto,
      onSave,
      onDelete,
    }: {
      variant: string;
      category?: string | null;
      planId?: string | null;
      initialProduct?: { id: string } | null;
      onPickPhoto?: () => Promise<unknown>;
      onSave?: (product: unknown) => void;
      onDelete?: (id: string) => void;
    }) =>
      createElement(
        "div",
        {
          "data-testid": "product-form-screen",
          "data-variant": variant,
          "data-category": category ?? "",
          "data-plan": planId ?? "",
          "data-initial-id": initialProduct?.id ?? "",
        },
        createElement(
          "button",
          { type: "button", onClick: () => void onPickPhoto?.() },
          "pick-photo",
        ),
        createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onSave?.({
                ...PRODUCT,
                id: initialProduct?.id ?? "product-new",
                name: "Cuernito nuevo",
              }),
          },
          "save-product",
        ),
        createElement(
          "button",
          { type: "button", onClick: () => onDelete?.("product-1") },
          "delete-product",
        ),
      ),
    BusinessProfessionalServicesScreen: ({
      variant,
      services,
      quota,
      tabs,
      onChange,
      onPublish,
      onSelectStep,
    }: {
      variant: string;
      services: readonly unknown[];
      quota: number;
      tabs?: readonly { id: string; target: string }[];
      onChange?: (services: readonly unknown[]) => void;
      onPublish?: () => void;
      onSelectStep?: (tab: { id: string; target: string }) => void;
    }) =>
      createElement(
        "div",
        {
          "data-testid": "professional-services-screen",
          "data-variant": variant,
          "data-quota": String(quota),
          "data-count": String(services.length),
        },
        createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChange?.([
                ...services,
                {
                  id: "service-new",
                  name: "Contratos",
                  description: "Asesoría",
                  modality: "online",
                  priceCents: null,
                },
              ]),
          },
          "add-service",
        ),
        createElement("button", { type: "button", onClick: () => onPublish?.() }, "publish"),
        createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const tab = tabs?.[0];

              if (tab !== undefined) {
                onSelectStep?.(tab);
              }
            },
          },
          "select-tab",
        ),
      ),
    BusinessTradeCatalogScreen: ({
      variant,
      step,
      services,
      works,
      workPhotosOwnsMedia,
      tabs,
      onChangeServices,
      onChangeWorks,
      onChangeWorkPhotosOwnsMedia,
      onPickPhoto,
      onComplete,
      onSelectStep,
      onContinue,
    }: {
      variant: string;
      step: string | number;
      services: readonly unknown[];
      works: readonly unknown[];
      workPhotosOwnsMedia: boolean;
      tabs?: readonly { id: string; target: string }[];
      onChangeServices?: (services: readonly unknown[]) => void;
      onChangeWorks?: (works: readonly unknown[]) => void;
      onChangeWorkPhotosOwnsMedia?: (ownsMedia: boolean) => void;
      onPickPhoto?: () => Promise<unknown>;
      onComplete?: () => void;
      onSelectStep?: (tab: { id: string; target: string }) => void;
      onContinue?: () => void;
    }) =>
      createElement(
        "div",
        {
          "data-testid": "trade-catalog-screen",
          "data-variant": variant,
          "data-step": String(step),
          "data-services": String(services.length),
          "data-works": String(works.length),
          "data-owns": String(workPhotosOwnsMedia),
        },
        createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChangeServices?.([
                ...services,
                {
                  id: "service-new",
                  name: "Cableado",
                  description: "",
                  modality: null,
                  priceCents: null,
                },
              ]),
          },
          "add-service",
        ),
        createElement(
          "button",
          {
            type: "button",
            onClick: () =>
              onChangeWorks?.([
                ...works,
                {
                  id: "work-new",
                  title: "Trabajo",
                  description: "Trabajo",
                  serviceId: null,
                },
              ]),
          },
          "add-work",
        ),
        createElement(
          "button",
          { type: "button", onClick: () => onChangeWorkPhotosOwnsMedia?.(!workPhotosOwnsMedia) },
          "toggle-photos",
        ),
        createElement("button", { type: "button", onClick: () => void onPickPhoto?.() }, "pick"),
        createElement("button", { type: "button", onClick: () => onContinue?.() }, "continue"),
        createElement("button", { type: "button", onClick: () => onComplete?.() }, "complete"),
        createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              const tab = tabs?.[0];

              if (tab !== undefined) {
                onSelectStep?.(tab);
              }
            },
          },
          "tab",
        ),
      ),
  };
});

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

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();

  act(() => {
    button?.click();
  });
}

function screenNode(testID: string): Element | null {
  return container?.querySelector(`[data-testid="${testID}"]`) ?? null;
}

beforeEach(() => {
  nav.push.mockClear();
  nav.replace.mockClear();
  nav.guard = null;
  nav.search = new URLSearchParams();
  nav.variant = "web";
  state.ready = true;
  state.draft = completeDraft({
    catalog: { ...EMPTY_CATALOG, products: [PRODUCT] },
  });
  state.updateCatalog.mockClear();
  media.pickBusinessImage.mockClear();
});

afterEach(() => {
  if (root !== null) {
    act(() => {
      root?.unmount();
    });
  }

  container?.remove();
  root = null;
  container = null;
});

describe("BusinessRegistrationProductsPage", () => {
  it("renders the product list with the plan quota and wires add/edit navigation", () => {
    renderComponent(createElement(BusinessRegistrationProductsPage));

    const node = screenNode("products-screen");

    expect(node?.getAttribute("data-variant")).toBe("web");
    expect(node?.getAttribute("data-quota")).toBe("50");
    expect(node?.getAttribute("data-ids")).toBe("product-1");

    click("add-product");
    click("edit-product");

    expect(nav.push).toHaveBeenNthCalledWith(1, "/owner/register/products/form");
    expect(nav.push).toHaveBeenNthCalledWith(2, "/owner/register/products/form?id=product-1");
  });

  it("redirects through the catalog route guard when access is not allowed", async () => {
    nav.guard = "/owner/register/flyer";

    renderComponent(createElement(BusinessRegistrationProductsPage));

    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/owner/register/flyer"));
    expect(screenNode("products-screen")).toBeNull();
  });

  it("navigates to publish and across registration steps from the product list", () => {
    renderComponent(createElement(BusinessRegistrationProductsPage));

    click("publish-products");
    click("select-catalog-tab");

    expect(nav.push).toHaveBeenNthCalledWith(1, "/owner/register/publish");
    expect(nav.push).toHaveBeenNthCalledWith(2, "/owner/register/products");
  });

  it("renders nothing until the draft hook is ready or when no draft exists", () => {
    state.ready = false;

    renderComponent(createElement(BusinessRegistrationProductsPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("products-screen")).toBeNull();

    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;

    state.ready = true;
    state.draft = undefined;
    renderComponent(createElement(BusinessRegistrationProductsPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("products-screen")).toBeNull();
  });
});

describe("BusinessProductFormPage", () => {
  it("renders a new product form, picks photos and saves the product", () => {
    renderComponent(createElement(BusinessProductFormPage));

    const node = screenNode("product-form-screen");

    expect(node?.getAttribute("data-category")).toBe("food");
    expect(node?.getAttribute("data-plan")).toBe("commerce");
    expect(node?.getAttribute("data-initial-id")).toBe("");

    click("pick-photo");
    expect(media.pickBusinessImage).toHaveBeenCalledTimes(1);
    expect(media.pickBusinessImage.mock.calls[0]?.[0]).toBeInstanceOf(HTMLInputElement);

    click("save-product");

    expect(state.updateCatalog).toHaveBeenCalledWith({
      products: [PRODUCT, { ...PRODUCT, id: "product-new", name: "Cuernito nuevo" }],
    });
    expect(nav.push).toHaveBeenCalledWith("/owner/register/products");
  });

  it("hydrates an existing product, updates it and deletes it", () => {
    nav.search = new URLSearchParams({ id: "product-1" });

    const first = renderComponent(createElement(BusinessProductFormPage));

    expect(first).toBeUndefined();
    expect(screenNode("product-form-screen")?.getAttribute("data-initial-id")).toBe("product-1");

    click("save-product");
    expect(state.updateCatalog).toHaveBeenLastCalledWith({
      products: [{ ...PRODUCT, name: "Cuernito nuevo" }],
    });
    expect(nav.push).toHaveBeenCalledWith("/owner/register/products");

    click("delete-product");
    expect(state.updateCatalog).toHaveBeenLastCalledWith({ products: [] });
    expect(nav.push).toHaveBeenCalledTimes(2);
  });

  it("redirects to the product list for an unknown product id", async () => {
    nav.search = new URLSearchParams({ id: "missing" });

    renderComponent(createElement(BusinessProductFormPage));

    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/owner/register/products"));
    expect(screenNode("product-form-screen")).toBeNull();
  });

  it("redirects when the catalog route guard rejects the form", async () => {
    nav.guard = "/owner/register/flyer";

    renderComponent(createElement(BusinessProductFormPage));

    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/owner/register/flyer"));
    expect(screenNode("product-form-screen")).toBeNull();
  });

  it("renders nothing until the draft hook is ready", () => {
    state.ready = false;

    renderComponent(createElement(BusinessProductFormPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("product-form-screen")).toBeNull();
  });
});

describe("BusinessRegistrationServicesPage", () => {
  it("renders the professional services screen and persists changes", () => {
    state.draft = completeDraft({ category: "professional", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServicesPage));

    const node = screenNode("professional-services-screen");

    expect(node?.getAttribute("data-variant")).toBe("web");
    expect(node?.getAttribute("data-quota")).toBe("30");

    click("add-service");

    expect(state.updateCatalog).toHaveBeenCalledWith({
      services: [
        {
          id: "service-new",
          name: "Contratos",
          description: "Asesoría",
          modality: "online",
          priceCents: null,
        },
      ],
    });
  });

  it("renders the combined trade screen on tablet/web and wires catalog changes", () => {
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServicesPage));

    const node = screenNode("trade-catalog-screen");

    expect(node?.getAttribute("data-step")).toBe("combined");
    expect(media.pickBusinessImage).not.toHaveBeenCalled();

    click("add-service");
    click("add-work");
    click("toggle-photos");
    click("pick");

    expect(state.updateCatalog).toHaveBeenNthCalledWith(1, {
      services: [
        { id: "service-new", name: "Cableado", description: "", modality: null, priceCents: null },
      ],
    });
    expect(state.updateCatalog).toHaveBeenNthCalledWith(2, {
      workEntries: [
        {
          id: "work-new",
          title: "Trabajo",
          description: "Trabajo",
          serviceId: null,
        },
      ],
    });
    expect(state.updateCatalog).toHaveBeenNthCalledWith(3, {
      workPhotos: { ownsMedia: true },
    });
    expect(media.pickBusinessImage).toHaveBeenCalledTimes(1);
  });

  it("renders step 1 on mobile web and advances to works", () => {
    nav.variant = "mobile";
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServicesPage));

    expect(screenNode("trade-catalog-screen")?.getAttribute("data-step")).toBe("1");

    click("continue");

    expect(nav.push).toHaveBeenCalledWith("/owner/register/services/works");
  });

  it("redirects when the catalog route guard rejects access", async () => {
    nav.guard = "/owner/register/flyer";

    renderComponent(createElement(BusinessRegistrationServicesPage));

    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/owner/register/flyer"));
    expect(screenNode("professional-services-screen")).toBeNull();
    expect(screenNode("trade-catalog-screen")).toBeNull();
  });

  it("navigates to publish and across steps from the professional services screen", () => {
    state.draft = completeDraft({ category: "professional", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServicesPage));

    expect(screenNode("professional-services-screen")).not.toBeNull();

    click("publish");
    click("select-tab");

    expect(nav.push).toHaveBeenNthCalledWith(1, "/owner/register/publish");
    expect(nav.push).toHaveBeenNthCalledWith(2, "/owner/register/products");
  });

  it("navigates to publish and across steps from the trade catalog screen", () => {
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServicesPage));

    expect(screenNode("trade-catalog-screen")).not.toBeNull();

    click("complete");
    click("tab");

    expect(nav.push).toHaveBeenNthCalledWith(1, "/owner/register/publish");
    expect(nav.push).toHaveBeenNthCalledWith(2, "/owner/register/products");
  });

  it("renders nothing until the draft hook is ready or when no draft exists", () => {
    state.ready = false;

    renderComponent(createElement(BusinessRegistrationServicesPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("trade-catalog-screen")).toBeNull();

    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;

    state.ready = true;
    state.draft = undefined;
    renderComponent(createElement(BusinessRegistrationServicesPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("trade-catalog-screen")).toBeNull();
  });
});

describe("BusinessRegistrationServiceWorksPage", () => {
  it("renders step 2 on mobile", () => {
    nav.variant = "mobile";
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    expect(screenNode("trade-catalog-screen")?.getAttribute("data-step")).toBe("2");

    click("add-work");
    click("continue");

    expect(state.updateCatalog).toHaveBeenCalledWith({
      workEntries: [
        {
          id: "work-new",
          title: "Trabajo",
          description: "Trabajo",
          serviceId: null,
        },
      ],
    });
    expect(nav.push).not.toHaveBeenCalledWith("/owner/register/services/photos");
  });

  it("renders the combined view on tablet/web", () => {
    nav.variant = "tablet";
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    expect(screenNode("trade-catalog-screen")?.getAttribute("data-step")).toBe("combined");
  });

  it("redirects professional services and guard rejections", async () => {
    state.draft = completeDraft({ category: "professional", planId: "trades" });
    nav.guard = "/owner/register/services";

    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/owner/register/services"));
    expect(screenNode("trade-catalog-screen")).toBeNull();
  });

  it("wires every catalog change, the photo picker and publish navigation", () => {
    nav.variant = "mobile";
    state.draft = completeDraft({ category: "trades", planId: "trades" });

    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    click("pick");
    click("add-service");
    click("toggle-photos");
    click("complete");
    click("tab");

    expect(media.pickBusinessImage).toHaveBeenCalledTimes(1);
    expect(media.pickBusinessImage.mock.calls[0]?.[0]).toBeInstanceOf(HTMLInputElement);
    expect(state.updateCatalog).toHaveBeenNthCalledWith(1, {
      services: [
        { id: "service-new", name: "Cableado", description: "", modality: null, priceCents: null },
      ],
    });
    expect(state.updateCatalog).toHaveBeenNthCalledWith(2, { workPhotos: { ownsMedia: true } });
    expect(nav.push).toHaveBeenNthCalledWith(1, "/owner/register/publish");
    expect(nav.push).toHaveBeenNthCalledWith(2, "/owner/register/products");
  });

  it("renders nothing until the draft hook is ready or when no draft exists", () => {
    state.ready = false;

    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("trade-catalog-screen")).toBeNull();

    act(() => root?.unmount());
    container?.remove();
    root = null;
    container = null;

    state.ready = true;
    state.draft = undefined;
    renderComponent(createElement(BusinessRegistrationServiceWorksPage));

    expect(nav.replace).not.toHaveBeenCalled();
    expect(screenNode("trade-catalog-screen")).toBeNull();
  });
});
