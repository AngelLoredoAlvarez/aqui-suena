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
  useBusinessRegistrationDraft: () => draft,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  BusinessDetailsScreen: ({
    category,
    onPickLogo,
    onPickCover,
    onSubmit,
    variant,
  }: {
    category?: string | null;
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
    ),
  businessRegistrationRoutes: {
    category: "/owner/register",
    subcategory: "/owner/register/subcategory",
    details: "/owner/register/details",
    plan: "/owner/register/plan",
  },
  businessRegistrationClassificationComplete: () => true,
  businessRegistrationResumePath: () => "/owner/register",
  useBusinessRegistrationSpotTab: () => false,
  businessRegistrationStepTabs: () => [],
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  parseBusinessClassificationParams: () => ({
    category: "food",
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  }),
}));

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function renderComponent(element: ReactElement): void {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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
  draft.updateClassification.mockClear();
  draft.updateDetails.mockClear();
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
  delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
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
});
