// @vitest-environment jsdom

import BusinessRegistrationPaymentPage from "@aqui-suena/web/app/owner/register/payment/page";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

const draftState = vi.hoisted(() => ({
  ready: true,
  draft: {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: { name: "Casa Rosa", phone: "4871078749" },
    plan: { planId: "commerce", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [{}], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  } as unknown,
}));

const session = vi.hoisted(() => ({
  user: undefined as { id: string; email: string | null } | undefined,
}));

const nav = vi.hoisted(() => ({ guard: null as string | null }));

const tokenize = vi.hoisted(() => ({
  card: vi.fn(
    async (_input: {
      readonly card: {
        readonly number: string;
        readonly name: string;
        readonly expMonth: string;
        readonly expYear: string;
        readonly cvc: string;
      };
      readonly publicKey: string | undefined;
    }) => "tok_1",
  ),
}));

const paymentState = vi.hoisted(() => ({
  payment: null as null | Record<string, unknown>,
  submitting: false,
  refreshing: false,
  error: null as "submit" | "refresh" | null,
  submit: vi.fn(),
  refresh: vi.fn(),
  reset: vi.fn(),
}));

type CardInput = {
  readonly number: string;
  readonly name: string;
  readonly expMonth: string;
  readonly expYear: string;
  readonly cvc: string;
};

const paymentHook = vi.hoisted(() => ({
  options: null as null | {
    readonly customerName: string;
    readonly customerPhone?: string;
    readonly tokenizeCard: (card: CardInput) => Promise<string>;
  },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@aqui-suena/ui/auth", () => ({
  useAuthSession: () => session,
}));

vi.mock("@aqui-suena/ui/business-registration/use-business-registration-draft", () => ({
  useBusinessRegistrationDraft: () => draftState,
}));

vi.mock("@aqui-suena/ui/business-registration", () => ({
  EMPTY_BUSINESS_CLASSIFICATION: {
    category: null,
    subcategory: null,
    categoryOther: null,
    subcategoryOther: null,
  },
  businessRegistrationPaymentRouteGuard: () => nav.guard,
  tokenizeConektaCard: tokenize.card,
  useBusinessRegistrationPayment: (options: {
    readonly customerName: string;
    readonly customerPhone?: string;
    readonly tokenizeCard: (card: CardInput) => Promise<string>;
  }) => {
    paymentHook.options = options;
    return paymentState;
  },
  BusinessPaymentScreen: ({
    variant,
    planId,
    billingPeriod,
    initialMethod,
    submitting,
    error,
    onSubmit,
  }: {
    variant: string;
    planId: string;
    billingPeriod: string;
    initialMethod: string;
    submitting: boolean;
    error: boolean;
    onSubmit?: (input: { method: "cash" }) => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "payment-screen",
        "data-variant": variant,
        "data-plan": planId,
        "data-billing": billingPeriod,
        "data-method": initialMethod,
        "data-submitting": String(submitting),
        "data-error": String(error),
      },
      createElement(
        "button",
        { type: "button", onClick: () => onSubmit?.({ method: "cash" }) },
        "pay",
      ),
    ),
  BusinessPaymentResultScreen: ({
    variant,
    payment,
    planId,
    email,
    refreshing,
    refreshError,
    onRefresh,
    onRetry,
    onChooseMethod,
    onCopy,
    onOpenNextAction,
    onViewBusiness,
  }: {
    variant: string;
    payment: { id: string; method: "card" | "cash" | "spei"; nextActionUrl: string | null };
    planId: string;
    email: string | null;
    refreshing: boolean;
    refreshError: boolean;
    onRefresh?: () => void;
    onRetry?: () => void;
    onChooseMethod?: (method?: "card" | "cash" | "spei") => void;
    onCopy?: (text: string) => void;
    onOpenNextAction?: () => void;
    onViewBusiness?: () => void;
  }) =>
    createElement(
      "div",
      {
        "data-testid": "payment-result-screen",
        "data-variant": variant,
        "data-payment": payment.id,
        "data-plan": planId,
        "data-email": email ?? "",
        "data-refreshing": String(refreshing),
        "data-refresh-error": String(refreshError),
      },
      createElement("button", { type: "button", onClick: () => onRefresh?.() }, "refresh"),
      createElement("button", { type: "button", onClick: () => onRetry?.() }, "retry"),
      createElement("button", { type: "button", onClick: () => onChooseMethod?.("cash") }, "cash"),
      createElement("button", { type: "button", onClick: () => onChooseMethod?.() }, "change"),
      createElement("button", { type: "button", onClick: () => onCopy?.("1234") }, "copy"),
      createElement(
        "button",
        { type: "button", onClick: () => onOpenNextAction?.() },
        "next-action",
      ),
      createElement(
        "button",
        { type: "button", onClick: () => onViewBusiness?.() },
        "view-business",
      ),
    ),
}));

vi.mock("@aqui-suena/web/app/auth-page-shell", () => ({
  AuthPageShell: ({ children }: { children: (variant: "web") => React.ReactNode }) =>
    createElement("div", { "data-testid": "auth-page-shell" }, children("web")),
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

function node(testID: string): Element | null {
  return container?.querySelector(`[data-testid="${testID}"]`) ?? null;
}

function click(label: string): void {
  const button = Array.from(container?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent === label,
  );

  expect(button).not.toBeUndefined();
  act(() => button?.click());
}

const PAYMENT = {
  id: "pay-1",
  status: "pending",
  method: "cash",
  billingInterval: "annual",
  amount: 149000,
  currency: "MXN",
  reference: "1234",
  nextActionUrl: "https://3ds.conekta.com/session/1",
  expiresAt: null,
  failureReason: null,
  periodStart: null,
  periodEnd: null,
  paidAt: null,
  createdAt: "2026-12-17T12:00:00.000Z",
};

afterEach(() => {
  if (root !== null) {
    act(() => root?.unmount());
  }

  container?.remove();
  root = null;
  container = null;
  vi.unstubAllGlobals();
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  draftState.ready = true;
  draftState.draft = {
    classification: {
      category: "food",
      subcategory: null,
      categoryOther: null,
      subcategoryOther: null,
    },
    details: { name: "Casa Rosa", phone: "4871078749" },
    plan: { planId: "commerce", billingPeriod: "annual" },
    flyer: { ownsMedia: true },
    catalog: { products: [{}], services: [], workEntries: [], workPhotos: { ownsMedia: false } },
  };
  session.user = { id: "user-1", email: "owner@example.com" };
  nav.guard = null;
  paymentHook.options = null;
  tokenize.card.mockClear();
  paymentState.payment = null;
  paymentState.submitting = false;
  paymentState.refreshing = false;
  paymentState.error = null;
  paymentState.submit.mockClear();
  paymentState.refresh.mockClear();
  paymentState.reset.mockClear();
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

describe("BusinessRegistrationPaymentPage", () => {
  it("renders the payment form and wires the hook", () => {
    paymentState.submitting = true;
    paymentState.error = "submit";
    renderComponent(createElement(BusinessRegistrationPaymentPage));

    expect(node("payment-screen")?.getAttribute("data-plan")).toBe("commerce");
    expect(node("payment-screen")?.getAttribute("data-billing")).toBe("annual");
    expect(node("payment-screen")?.getAttribute("data-submitting")).toBe("true");
    expect(node("payment-screen")?.getAttribute("data-error")).toBe("true");

    click("pay");
    expect(paymentState.submit).toHaveBeenCalledWith({ method: "cash" });
    expect(paymentHook.options?.customerName).toBe("Casa Rosa");
    expect(paymentHook.options?.customerPhone).toBe("4871078749");
  });

  it("renders the result screen and wires copy, refresh, retry, method change and navigation", () => {
    paymentState.payment = PAYMENT;
    paymentState.refreshing = true;
    paymentState.error = "refresh";
    const writeText = vi.fn();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderComponent(createElement(BusinessRegistrationPaymentPage));

    expect(node("payment-result-screen")?.getAttribute("data-payment")).toBe("pay-1");
    expect(node("payment-result-screen")?.getAttribute("data-email")).toBe("owner@example.com");
    expect(node("payment-result-screen")?.getAttribute("data-refreshing")).toBe("true");
    expect(node("payment-result-screen")?.getAttribute("data-refresh-error")).toBe("true");

    click("refresh");
    expect(paymentState.refresh).toHaveBeenCalledTimes(1);
    click("retry");
    expect(paymentState.reset).toHaveBeenCalledTimes(1);
    click("cash");
    click("change");
    expect(paymentState.reset).toHaveBeenCalledTimes(3);
    click("copy");
    expect(writeText).toHaveBeenCalledWith("1234");
    click("view-business");
    expect(router.push).toHaveBeenCalledWith("/owner");
  });

  it("opens the card verification action and ignores missing next action", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });

    paymentState.payment = {
      ...PAYMENT,
      method: "card",
      nextActionUrl: "https://3ds.conekta.com/1",
    };

    renderComponent(createElement(BusinessRegistrationPaymentPage));

    click("next-action");
    expect(assign).toHaveBeenCalledWith("https://3ds.conekta.com/1");
  });

  it("redirects guarded states and hides the form when no paid plan is available", () => {
    nav.guard = "/owner/register/products";
    renderComponent(createElement(BusinessRegistrationPaymentPage));
    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(node("payment-screen")).toBeNull();

    nav.guard = null;
    draftState.draft = undefined;
    renderComponent(createElement(BusinessRegistrationPaymentPage));
    expect(node("payment-screen")).toBeNull();
  });

  it("tokenizes the card with the configured public key", async () => {
    renderComponent(createElement(BusinessRegistrationPaymentPage));

    const card = {
      number: "4242424242424242",
      name: "Casa Rosa",
      expMonth: "12",
      expYear: "2030",
      cvc: "123",
    };

    expect(paymentHook.options).not.toBeNull();
    await expect(paymentHook.options?.tokenizeCard(card)).resolves.toBe("tok_1");
    expect(tokenize.card).toHaveBeenCalledWith({
      card,
      publicKey: process.env.NEXT_PUBLIC_CONEKTA_PUBLIC_KEY,
    });
  });

  it("renders nothing until the draft hook is ready", () => {
    draftState.ready = false;

    renderComponent(createElement(BusinessRegistrationPaymentPage));

    expect(router.replace).not.toHaveBeenCalled();
    expect(node("payment-screen")).toBeNull();
  });

  it("hides the account email when the session has no address", () => {
    session.user = undefined;
    paymentState.payment = PAYMENT;

    renderComponent(createElement(BusinessRegistrationPaymentPage));

    expect(node("payment-result-screen")?.getAttribute("data-email")).toBe("");
  });

  it("skips clipboard writes when the browser exposes no clipboard", () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    paymentState.payment = PAYMENT;

    renderComponent(createElement(BusinessRegistrationPaymentPage));

    expect(() => click("copy")).not.toThrow();
  });

  it("ignores the next action when the payment has no redirect URL", () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    paymentState.payment = { ...PAYMENT, nextActionUrl: null };

    renderComponent(createElement(BusinessRegistrationPaymentPage));

    click("next-action");
    expect(assign).not.toHaveBeenCalled();
  });
});
