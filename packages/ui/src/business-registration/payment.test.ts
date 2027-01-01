import { tokenizeConektaCard } from "@aqui-suena/ui/business-registration/conekta-tokenizer";
import {
  businessPaymentResultMode,
  createBusinessPaymentIdempotencyKey,
  formatBusinessCardExpiry,
  formatBusinessCardNumber,
  parseBusinessCardExpiry,
  sanitizeBusinessCardCvv,
  sanitizeBusinessCardExpiry,
  sanitizeBusinessCardNumber,
  validateBusinessCardForm,
} from "@aqui-suena/ui/business-registration/payment";
import { describe, expect, it, vi } from "vitest";

const VALID_CARD = {
  number: "4242 4242 4242 4242",
  name: "Ana Pérez",
  expiry: "12/28",
  cvv: "123",
};

describe("business card form model", () => {
  it("sanitizes and formats card number, expiry and CVV", () => {
    expect(sanitizeBusinessCardNumber("4242-4242 4242 4242abc9")).toBe("42424242424242429");
    expect(sanitizeBusinessCardNumber("1".repeat(25))).toHaveLength(19);
    expect(formatBusinessCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatBusinessCardNumber("42424242")).toBe("4242 4242");

    expect(sanitizeBusinessCardExpiry("1a2/2b6")).toBe("1226");
    expect(sanitizeBusinessCardExpiry("12345")).toBe("1234");
    expect(formatBusinessCardExpiry("1226")).toBe("12/26");
    expect(formatBusinessCardExpiry("12")).toBe("12");
    expect(formatBusinessCardExpiry("122")).toBe("12/2");

    expect(sanitizeBusinessCardCvv("12a34")).toBe("1234");
    expect(sanitizeBusinessCardCvv("12345")).toBe("1234");
  });

  it("parses a valid expiry into month and four-digit year", () => {
    expect(parseBusinessCardExpiry("12/28")).toEqual({ expMonth: "12", expYear: "2028" });
    expect(parseBusinessCardExpiry("01/26")).toEqual({ expMonth: "01", expYear: "2026" });
    expect(parseBusinessCardExpiry("13/28")).toBeNull();
    expect(parseBusinessCardExpiry("00/28")).toBeNull();
    expect(parseBusinessCardExpiry("12/2")).toBeNull();
  });

  it("validates the card form", () => {
    expect(validateBusinessCardForm(VALID_CARD)).toEqual({});
    expect(validateBusinessCardForm({ number: "", name: " ", expiry: "", cvv: "" })).toEqual({
      number: "required",
      name: "required",
      expiry: "required",
      cvv: "required",
    });
    expect(
      validateBusinessCardForm({
        number: "4242 4242 4242 4241",
        name: "Ana Pérez",
        expiry: "13/28",
        cvv: "12",
      }),
    ).toEqual({
      number: "invalid",
      expiry: "invalid",
      cvv: "invalid",
    });
    expect(
      validateBusinessCardForm({
        number: "4242 4242 4242 4241",
        name: "Ana Pérez",
        expiry: "12/28",
        cvv: "123",
      }),
    ).toEqual({ number: "invalid" });
  });

  it("creates an idempotency key with enough entropy", () => {
    const key = createBusinessPaymentIdempotencyKey({
      now: 1798750000000,
      random: () => 0.5,
      prefix: "pay",
    });

    expect(key).toMatch(/^pay-/);
    expect(key.length).toBeGreaterThanOrEqual(8);
    expect(key).not.toBe(
      createBusinessPaymentIdempotencyKey({ now: 1798750000000, random: () => 0.7, prefix: "pay" }),
    );
  });
});

describe("businessPaymentResultMode", () => {
  it("maps payment status and method to the result screen mode", () => {
    expect(businessPaymentResultMode({ status: "completed", method: "card" })).toBe("success");
    expect(businessPaymentResultMode({ status: "failed", method: "card" })).toBe("declined");
    expect(businessPaymentResultMode({ status: "expired", method: "cash" })).toBe("expired");
    expect(businessPaymentResultMode({ status: "refunded", method: "card" })).toBe("refunded");
    expect(businessPaymentResultMode({ status: "pending", method: "cash" })).toBe("cash-reference");
    expect(businessPaymentResultMode({ status: "pending", method: "spei" })).toBe("spei-reference");
    expect(
      businessPaymentResultMode({ status: "pending", method: "card", nextActionUrl: null }),
    ).toBe("pending");
    expect(
      businessPaymentResultMode({
        status: "pending",
        method: "card",
        nextActionUrl: "https://3ds.conekta.com/session/1",
      }),
    ).toBe("card-redirect");
  });
});

describe("tokenizeConektaCard", () => {
  it("posts the card to Conekta with the public key and returns the token id", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "tok_123" }),
    });

    await expect(
      tokenizeConektaCard({
        card: {
          number: "4242424242424242",
          name: "Ana Pérez",
          expMonth: "12",
          expYear: "2028",
          cvc: "123",
        },
        publicKey: "key_public",
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    ).resolves.toBe("tok_123");
    expect(fetchImpl).toHaveBeenCalledWith("https://api.conekta.io/tokens", {
      method: "POST",
      headers: {
        Accept: "application/vnd.conekta-v2.3.0+json",
        "Content-Type": "application/json",
        Authorization: "Bearer key_public",
      },
      body: JSON.stringify({
        type: "card",
        card: {
          number: "4242424242424242",
          name: "Ana Pérez",
          exp_month: "12",
          exp_year: "2028",
          cvc: "123",
        },
      }),
    });
  });

  it("requires a public key and rejects provider or malformed responses", async () => {
    await expect(
      tokenizeConektaCard({
        card: {
          number: "4242424242424242",
          name: "Ana Pérez",
          expMonth: "12",
          expYear: "2028",
          cvc: "123",
        },
        publicKey: "   ",
      }),
    ).rejects.toThrow("Conekta public key");

    await expect(
      tokenizeConektaCard({
        card: {
          number: "4242424242424242",
          name: "Ana Pérez",
          expMonth: "12",
          expYear: "2028",
          cvc: "123",
        },
        publicKey: "key_public",
        fetchImpl: vi.fn().mockResolvedValue({
          ok: false,
          status: 422,
          json: async () => ({}),
        }) as unknown as typeof fetch,
      }),
    ).rejects.toThrow("Card tokenization failed");

    await expect(
      tokenizeConektaCard({
        card: {
          number: "4242424242424242",
          name: "Ana Pérez",
          expMonth: "12",
          expYear: "2028",
          cvc: "123",
        },
        publicKey: "key_public",
        fetchImpl: vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({}),
        }) as unknown as typeof fetch,
      }),
    ).rejects.toThrow("token");
  });
});
