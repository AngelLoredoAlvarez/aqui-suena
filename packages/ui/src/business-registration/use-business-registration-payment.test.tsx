// @vitest-environment jsdom

import type { BillingPayment } from "@aqui-suena/api/client/billing";
import { useBusinessRegistrationPayment } from "@aqui-suena/ui/business-registration/use-business-registration-payment";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  createBillingCheckout: vi.fn(),
  fetchBillingPayment: vi.fn(),
}));

vi.mock("@aqui-suena/api/client/billing", () => api);

const PAYMENT: BillingPayment = {
  id: "pay-1",
  status: "pending",
  method: "cash",
  billingInterval: "annual",
  amount: 99000,
  currency: "MXN",
  reference: "1234",
  nextActionUrl: null,
  expiresAt: "2026-12-24T12:00:00.000Z",
  failureReason: null,
  periodStart: "2026-12-17T12:00:00.000Z",
  periodEnd: "2027-12-17T12:00:00.000Z",
  paidAt: null,
  createdAt: "2026-12-17T12:00:00.000Z",
};

const CARD = {
  number: "4242 4242 4242 4242",
  name: "Ana Pérez",
  expiry: "12/28",
  cvv: "123",
};

beforeEach(() => {
  api.createBillingCheckout.mockReset();
  api.fetchBillingPayment.mockReset();
});

function setup(options: { phone?: string } = {}) {
  const tokenizeCard = vi.fn(async () => "tok_1");

  const hook = renderHook(() =>
    useBusinessRegistrationPayment({
      planId: "trades",
      billingPeriod: "annual",
      customerName: "Casa Rosa",
      ...(options.phone === undefined ? {} : { customerPhone: options.phone }),
      tokenizeCard,
    }),
  );

  return { tokenizeCard, ...hook };
}

describe("useBusinessRegistrationPayment", () => {
  it("tokenizes and submits card payments", async () => {
    api.createBillingCheckout.mockResolvedValueOnce(PAYMENT);
    const { tokenizeCard, result } = setup({ phone: "4871078749" });

    await act(async () => {
      await result.current.submit({ method: "card", card: CARD });
    });

    expect(tokenizeCard).toHaveBeenCalledWith({
      number: "4242424242424242",
      name: "Ana Pérez",
      expMonth: "12",
      expYear: "2028",
      cvc: "123",
    });
    expect(api.createBillingCheckout).toHaveBeenCalledWith({
      planId: "trades",
      billingInterval: "annual",
      method: "card",
      idempotencyKey: expect.stringMatching(/^reg-/),
      cardToken: "tok_1",
      customerName: "Ana Pérez",
      customerPhone: "4871078749",
    });
    expect(result.current.payment).toEqual(PAYMENT);
    expect(result.current.error).toBeNull();
    expect(result.current.submitting).toBe(false);
  });

  it("submits cash and SPEI payments with reused idempotency keys per method", async () => {
    api.createBillingCheckout.mockResolvedValue(PAYMENT);
    const { tokenizeCard, result } = setup();

    await act(async () => {
      await result.current.submit({ method: "cash" });
    });

    const firstKey = api.createBillingCheckout.mock.calls[0]?.[0].idempotencyKey;

    expect(tokenizeCard).not.toHaveBeenCalled();
    expect(api.createBillingCheckout.mock.calls[0]?.[0]).toEqual({
      planId: "trades",
      billingInterval: "annual",
      method: "cash",
      idempotencyKey: firstKey,
      customerName: "Casa Rosa",
    });

    await act(async () => {
      await result.current.submit({ method: "cash" });
    });
    expect(api.createBillingCheckout.mock.calls[1]?.[0].idempotencyKey).toBe(firstKey);

    await act(async () => {
      await result.current.submit({ method: "spei" });
    });
    expect(api.createBillingCheckout.mock.calls[2]?.[0].idempotencyKey).not.toBe(firstKey);
  });

  it("reports tokenization, expiry and checkout errors", async () => {
    const { tokenizeCard, result } = setup();
    tokenizeCard.mockRejectedValueOnce(new Error("tokenize failed"));

    await act(async () => {
      await result.current.submit({ method: "card", card: CARD });
    });
    expect(result.current.error).toBe("submit");
    expect(api.createBillingCheckout).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.submit({
        method: "card",
        card: { ...CARD, expiry: "13/28" },
      });
    });
    expect(result.current.error).toBe("submit");
    expect(api.createBillingCheckout).not.toHaveBeenCalled();

    api.createBillingCheckout.mockRejectedValueOnce(new Error("api failed"));
    await act(async () => {
      await result.current.submit({ method: "cash" });
    });
    expect(result.current.error).toBe("submit");
    expect(result.current.submitting).toBe(false);
  });

  it("refreshes, reports refresh errors and resets", async () => {
    const { result } = setup();
    const updated = { ...PAYMENT, status: "completed" as const };

    await act(async () => {
      await result.current.refresh();
    });
    expect(api.fetchBillingPayment).not.toHaveBeenCalled();

    api.createBillingCheckout.mockResolvedValueOnce(PAYMENT);
    await act(async () => {
      await result.current.submit({ method: "cash" });
    });

    api.fetchBillingPayment.mockResolvedValueOnce(updated);
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.payment).toEqual(updated);
    expect(result.current.error).toBeNull();
    expect(result.current.refreshing).toBe(false);

    api.fetchBillingPayment.mockRejectedValueOnce(new Error("refresh failed"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe("refresh");

    act(() => result.current.reset());
    expect(result.current.payment).toBeNull();
    expect(result.current.error).toBeNull();
  });
});
