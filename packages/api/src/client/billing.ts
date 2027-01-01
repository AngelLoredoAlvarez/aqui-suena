import { resolveApiBaseUrl, trpcMutation, trpcQuery } from "@aqui-suena/api/client/core";
import {
  type BillingCheckoutInput,
  type BillingPayment,
  billingCheckoutInputSchema,
  billingPaymentSchema,
} from "@aqui-suena/api/domain/billing/payments/contract";
import * as v from "valibot";

export type { BillingCheckoutInput, BillingPayment };

const paymentResponseSchema = v.object({ payment: billingPaymentSchema });
const paymentIdInputSchema = v.object({ id: v.pipe(v.string(), v.minLength(1)) });

export async function createBillingCheckout(
  input: BillingCheckoutInput,
  baseUrl?: string,
): Promise<BillingPayment> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const parsed = v.parse(billingCheckoutInputSchema, input);

  return v.parse(paymentResponseSchema, await trpcMutation("billing.checkout.create", parsed, base))
    .payment;
}

export async function fetchBillingPayment(id: string, baseUrl?: string): Promise<BillingPayment> {
  const base = baseUrl ?? resolveApiBaseUrl();
  const input = v.parse(paymentIdInputSchema, { id });

  return v.parse(paymentResponseSchema, await trpcQuery("billing.payments.get", input, base))
    .payment;
}
