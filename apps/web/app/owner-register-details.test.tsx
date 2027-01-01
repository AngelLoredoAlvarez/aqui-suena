// @vitest-environment jsdom

import BusinessRegistrationDetailsPage from "@aqui-suena/web/app/owner/register/details/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const media = vi.hoisted(() => ({
  pickBusinessImage: vi.fn(async (_input: HTMLInputElement | null) => ({
    uri: "data:image/webp;base64,AAAA",
    mimeType: "image/webp",
  })),
}));

const draft = vi.hoisted(() => ({
  ready: true,
  draft: {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: {
      name: "",
      phone: "",
      whatsapp: "",
      address: "",
      phoneCountry: "MX",
      whatsappCountry: "MX",
      weeklyHours: [],
      specialHours: [],
      delivery: false,
      deliveryPricing: "free" as const,
      deliveryConditions: [],
      deliveryConditionOther: "",
      ownsMedia: false,
    },
  },
  updateClassification: vi.fn(),
  updateDetails: vi.fn(),
}));

const params = vi.hoisted(() => ({
  parsed: {
    category: "food" as string | null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  classificationComplete: true,
  hasDraft: true,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams({ category: "food" }),
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("mobile")),
}));

vi.mock("@aqui-suena/web/app/business-media", () => media);

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => ({
    ready: draft.ready,
    draft: params.hasDraft ? draft.draft : undefined,
    updateClassification: draft.updateClassification,
    updateDetails: draft.updateDetails,
  }),
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessDetailsScreen: ({
    category,
    tabs,
    onSelectStep,
    onDraftChange,
    onPickLogo,
    onPickCover,
    onSubmit,
    variant,
  }: {
    category?: string | null;
    tabs?: readonly { id: string; target: string }[];
    onSelectStep?: (tab: { id: string; target: string }) => void;
    onDraftChange?: (value: Record<string, unknown>) => void;
    onPickLogo?: () => Promise<unknown>;
    onPickCover?: () => Promise<unknown>;
    onSubmit?: (value: Record<string, unknown>) => void;
    variant: string;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "details-screen",
        "data-variant": variant,
        "data-category": category ?? "",
      },
      createElement("button", { type: "button", onClick: () => void onPickLogo?.() }, "pick-logo"),
      createElement(
        "button",
        { type: "button", onClick: () => void onPickCover?.() },
        "pick-cover",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onSubmit?.({ name: "Casa Rosa" }) },
        "submit-details",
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
        "select-details-tab",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onDraftChange?.({ name: "Casa Rosa" }) },
        "draft-details",
      ),
    ),
  businessRegistrationRoutes: {
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
  },
  businessRegistrationClassificationComplete: () => params.classificationComplete,
  businessRegistrationResumePath: () => "/owner/register",
  useBusinessRegistrationSpotTab: () => false,
  businessRegistrationStepTabs: () => [
    { id: "details", target: "/owner/register/details", enabled: true },
  ],
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  parseBusinessClassificationParams: () => params.parsed,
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

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();

  act(() => {
    button?.click();
  });
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  media.pickBusinessImage.mockClear();
  draft.ready = true;
  draft.updateClassification.mockClear();
  draft.updateDetails.mockClear();
  params.parsed = {
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  };
  params.classificationComplete = true;
  params.hasDraft = true;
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

describe("BusinessRegistrationDetailsPage", () => {
  it("wires both media pickers to the file input", async () => {
    renderComponent(createElement(BusinessRegistrationDetailsPage));

    expect(
      container?.querySelector('[data-testid="details-screen"]')?.getAttribute("data-category"),
    ).toBe("food");

    click("pick-logo");
    click("pick-cover");

    expect(media.pickBusinessImage).toHaveBeenCalledTimes(2);
    const input = media.pickBusinessImage.mock.calls[0]?.[0];
    expect(input).toBeInstanceOf(HTMLInputElement);

    if (input instanceof HTMLInputElement) {
      expect(input.getAttribute("type")).toBe("file");
      expect(input.getAttribute("accept")).toBe("image/jpeg,image/png,image/webp");
    }
  });

  it("saves submitted details and continues to the plan step", () => {
    renderComponent(createElement(BusinessRegistrationDetailsPage));

    click("submit-details");

    expect(draft.updateDetails).toHaveBeenCalledWith({ name: "Casa Rosa" });
    expect(router.push).toHaveBeenCalledWith("/owner/register/plan");
  });

  it("wires tab selection and draft changes", () => {
    renderComponent(createElement(BusinessRegistrationDetailsPage));

    click("select-details-tab");
    click("draft-details");

    expect(router.push).toHaveBeenCalledWith("/owner/register/details");
    expect(draft.updateDetails).toHaveBeenCalledWith({ name: "Casa Rosa" });
  });

  it("falls back to the saved classification when the URL carries no category", () => {
    params.parsed = {
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    };

    renderComponent(createElement(BusinessRegistrationDetailsPage));

    expect(
      container?.querySelector('[data-testid="details-screen"]')?.getAttribute("data-category"),
    ).toBe("food");
    expect(draft.updateClassification).not.toHaveBeenCalled();
  });

  it("falls back to the empty classification when neither the URL nor a draft exists", () => {
    params.parsed = {
      category: null,
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    };
    params.hasDraft = false;

    renderComponent(createElement(BusinessRegistrationDetailsPage));

    expect(
      container?.querySelector('[data-testid="details-screen"]')?.getAttribute("data-category"),
    ).toBe("");
    expect(draft.updateClassification).not.toHaveBeenCalled();
  });

  it("redirects to the first incomplete step when the classification is incomplete", () => {
    params.classificationComplete = false;

    renderComponent(createElement(BusinessRegistrationDetailsPage));

    expect(router.replace).toHaveBeenCalledWith("/owner/register");
    expect(container?.querySelector('[data-testid="details-screen"]')).toBeNull();
  });

  it("renders nothing until the draft hook is ready", () => {
    draft.ready = false;

    renderComponent(createElement(BusinessRegistrationDetailsPage));

    expect(router.replace).not.toHaveBeenCalled();
    expect(container?.querySelector('[data-testid="details-screen"]')).toBeNull();
  });
});
