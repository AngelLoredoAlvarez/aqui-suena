import {
  type BillingPayment,
  createBillingCheckout,
  fetchBillingPayment,
} from "@aqui-suena/api/client/billing";
import { afterEach, describe, expect, it, vi } from "vitest";

function makeTrpcResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ result: { data } }),
  } as unknown as Response;
}

const PAYMENT: BillingPayment = {
  id: "pay-1",
  status: "pending",
  method: "cash",
  billingInterval: "annual",
  amount: 99000,
  currency: "MXN",
  reference: "1234 5678 9012 34",
  nextActionUrl: null,
  expiresAt: "2026-12-24T12:00:00.000Z",
  failureReason: null,
  periodStart: "2026-12-17T12:00:00.000Z",
  periodEnd: "2027-12-17T12:00:00.000Z",
  paidAt: null,
  createdAt: "2026-12-17T12:00:00.000Z",
};

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("createBillingCheckout", () => {
  it("sends the validated checkout input and returns the payment", async () => {
    const fetchMock = vi.fn().mockResolvedValue(makeTrpcResponse({ payment: PAYMENT }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createBillingCheckout(
      {
        planId: "trades",
        billingInterval: "annual",
        method: "cash",
        idempotencyKey: "idem-12345678",
        customerName: "Casa Rosa",
        customerPhone: "4871078749",
      },
      "https://api.example.com",
    );

    expect(result).toEqual(PAYMENT);
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.com/trpc/billing.checkout.create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        planId: "trades",
        billingInterval: "annual",
        method: "cash",
        idempotencyKey: "idem-12345678",
        customerName: "Casa Rosa",
        customerPhone: "4871078749",
      }),
    });
  });

  it("rejects invalid input before making a request", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      createBillingCheckout(
        {
          planId: "community",
          billingInterval: "annual",
          method: "card",
          idempotencyKey: "short",
          customerName: "",
        } as never,
        "https://api.example.com",
      ),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a malformed response", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(makeTrpcResponse({ payment: { id: "pay-1" } })) as unknown as typeof fetch;

    await expect(
      createBillingCheckout(
        {
          planId: "trades",
          billingInterval: "annual",
          method: "cash",
          idempotencyKey: "idem-12345678",
          customerName: "Casa Rosa",
        },
        "https://api.example.com",
      ),
    ).rejects.toThrow();
  });
});

describe("fetchBillingPayment", () => {
  it("fetches and parses a payment by id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(makeTrpcResponse({ payment: PAYMENT }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(fetchBillingPayment("pay-1", "https://api.example.com")).resolves.toEqual(PAYMENT);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/trpc/billing.payments.get?input=%7B%22id%22%3A%22pay-1%22%7D",
    );
  });

  it("rejects a malformed payment payload", async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        makeTrpcResponse({ payment: { id: "pay-1", status: "unknown" } }),
      ) as unknown as typeof fetch;

    await expect(fetchBillingPayment("pay-1", "https://api.example.com")).rejects.toThrow();
  });
});
