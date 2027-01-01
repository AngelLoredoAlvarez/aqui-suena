// @vitest-environment jsdom

import BusinessRegistrationPaymentRoute from "@aqui-suena/mobile/app/owner/register/payment";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const nav = vi.hoisted(() => ({ guard: null as string | null }));
const linking = vi.hoisted(() => ({ openURL: vi.fn() }));
const session = vi.hoisted(() => ({
  user: { id: "user-1", email: "owner@example.com" } as { id: string; email: string | null },
}));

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

const paymentState = vi.hoisted(() => ({
  payment: null as null | Record<string, unknown>,
  submitting: false,
  refreshing: false,
  error: null as "submit" | "refresh" | null,
  submit: vi.fn(),
  refresh: vi.fn(),
  reset: vi.fn(),
}));

const hook = vi.hoisted(() => ({
  options: null as null | Record<string, unknown>,
  tokenize: vi.fn(async () => "tok_1"),
}));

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

vi.mock("expo-router", () => ({ useRouter: () => router }));

vi.mock("react-native", () => ({ Linking: linking }));

vi.mock("@aqui-suena/mobile/components/auth-route-shell", () => ({
  AuthRouteShell: ({ children }: { children: (variant: "mobile") => React.ReactNode }) =>
    React.createElement("div", { "data-testid": "auth-route-shell" }, children("mobile")),
}));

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
  tokenizeConektaCard: hook.tokenize,
  useBusinessRegistrationPayment: (options: Record<string, unknown>) => {
    hook.options = options;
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
    React.createElement(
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
      React.createElement(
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
    onOpenNextAction?: () => void;
    onViewBusiness?: () => void;
  }) =>
    React.createElement(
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
      React.createElement("button", { type: "button", onClick: () => onRefresh?.() }, "refresh"),
      React.createElement("button", { type: "button", onClick: () => onRetry?.() }, "retry"),
      React.createElement(
        "button",
        { type: "button", onClick: () => onChooseMethod?.("cash") },
        "cash",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onChooseMethod?.() },
        "change",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onOpenNextAction?.() },
        "next-action",
      ),
      React.createElement(
        "button",
        { type: "button", onClick: () => onViewBusiness?.() },
        "view-business",
      ),
    ),
}));

afterEach(() => {
  cleanup();
  linking.openURL.mockReset();
});

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
  nav.guard = null;
  session.user = { id: "user-1", email: "owner@example.com" };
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
  paymentState.payment = null;
  paymentState.submitting = false;
  paymentState.refreshing = false;
  paymentState.error = null;
  paymentState.submit.mockClear();
  paymentState.refresh.mockClear();
  paymentState.reset.mockClear();
  hook.options = null;
  hook.tokenize.mockReset().mockResolvedValue("tok_1");
});

describe("BusinessRegistrationPaymentRoute", () => {
  it("renders the payment form and wires the hook and tokenizer", () => {
    paymentState.submitting = true;
    paymentState.error = "submit";
    render(<BusinessRegistrationPaymentRoute />);

    expect(screen.getByTestId("payment-screen").getAttribute("data-plan")).toBe("commerce");
    expect(screen.getByTestId("payment-screen").getAttribute("data-billing")).toBe("annual");
    expect(screen.getByTestId("payment-screen").getAttribute("data-submitting")).toBe("true");
    expect(screen.getByTestId("payment-screen").getAttribute("data-error")).toBe("true");

    fireEvent.click(screen.getByText("pay"));
    expect(paymentState.submit).toHaveBeenCalledWith({ method: "cash" });
    expect(hook.options?.customerName).toBe("Casa Rosa");
    expect(hook.options?.customerPhone).toBe("4871078749");

    const tokenizeCard = hook.options?.tokenizeCard as (
      card: Record<string, string>,
    ) => Promise<string>;

    void tokenizeCard({
      number: "4242424242424242",
      name: "Ana",
      expMonth: "12",
      expYear: "2028",
      cvc: "123",
    });
    expect(hook.tokenize).toHaveBeenCalledWith({
      card: {
        number: "4242424242424242",
        name: "Ana",
        expMonth: "12",
        expYear: "2028",
        cvc: "123",
      },
      publicKey: process.env.EXPO_PUBLIC_CONEKTA_PUBLIC_KEY,
    });
  });

  it("renders the result screen and wires all actions including external verification", () => {
    paymentState.payment = PAYMENT;
    paymentState.refreshing = true;
    paymentState.error = "refresh";

    const view = render(<BusinessRegistrationPaymentRoute />);

    expect(screen.getByTestId("payment-result-screen").getAttribute("data-payment")).toBe("pay-1");
    expect(screen.getByTestId("payment-result-screen").getAttribute("data-email")).toBe(
      "owner@example.com",
    );
    expect(screen.getByTestId("payment-result-screen").getAttribute("data-refreshing")).toBe(
      "true",
    );
    expect(screen.getByTestId("payment-result-screen").getAttribute("data-refresh-error")).toBe(
      "true",
    );

    fireEvent.click(screen.getByText("refresh"));
    expect(paymentState.refresh).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("retry"));
    fireEvent.click(screen.getByText("cash"));
    fireEvent.click(screen.getByText("change"));
    expect(paymentState.reset).toHaveBeenCalledTimes(3);
    fireEvent.click(screen.getByText("next-action"));
    expect(linking.openURL).toHaveBeenCalledWith("https://3ds.conekta.com/session/1");
    fireEvent.click(screen.getByText("view-business"));
    expect(router.push).toHaveBeenCalledWith("/owner");

    paymentState.payment = { ...PAYMENT, method: "card", nextActionUrl: null };
    paymentState.error = null;
    paymentState.submitting = false;
    paymentState.payment = null;
    view.rerender(<BusinessRegistrationPaymentRoute />);
    expect(screen.getByTestId("payment-screen").getAttribute("data-method")).toBe("card");

    paymentState.payment = { ...PAYMENT, method: "card", nextActionUrl: null };
    view.rerender(<BusinessRegistrationPaymentRoute />);
    linking.openURL.mockClear();
    fireEvent.click(screen.getByText("next-action"));
    expect(linking.openURL).not.toHaveBeenCalled();
  });

  it("redirects guarded drafts and falls back to default hook options without a draft", () => {
    nav.guard = "/owner/register/products";
    render(<BusinessRegistrationPaymentRoute />);
    expect(router.replace).toHaveBeenCalledWith("/owner/register/products");
    expect(screen.queryByTestId("payment-screen")).toBeNull();
    cleanup();

    nav.guard = null;
    draftState.draft = undefined;
    render(<BusinessRegistrationPaymentRoute />);
    expect(screen.queryByTestId("payment-screen")).toBeNull();
    expect(hook.options?.planId).toBe("trades");
    expect(hook.options?.billingPeriod).toBe("annual");
    expect(hook.options?.customerName).toBe("");
    expect(hook.options?.customerPhone).toBeUndefined();

    draftState.ready = false;
    render(<BusinessRegistrationPaymentRoute />);
    expect(screen.queryByTestId("payment-screen")).toBeNull();
  });

  it("renders the result screen with no email for a null session", () => {
    session.user = null as unknown as { id: string; email: string | null };
    paymentState.payment = PAYMENT;
    render(<BusinessRegistrationPaymentRoute />);

    expect(screen.getByTestId("payment-result-screen").getAttribute("data-email")).toBe("");
  });

  it("hides the form when the plan is community", () => {
    (draftState.draft as { plan: { planId: string | null } }).plan.planId = "community";
    render(<BusinessRegistrationPaymentRoute />);

    expect(screen.queryByTestId("payment-screen")).toBeNull();
    expect(hook.options?.planId).toBe("trades");
  });
});
