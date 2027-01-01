import * as v from "valibot";

export const billingCheckoutInputSchema = v.object({
  planId: v.picklist(["trades", "commerce"]),
  billingInterval: v.picklist(["monthly", "annual"]),
  method: v.picklist(["card", "cash", "spei"]),
  idempotencyKey: v.pipe(v.string(), v.minLength(8), v.maxLength(128)),
  cardToken: v.optional(v.pipe(v.string(), v.minLength(1))),
  customerName: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(120)),
  customerPhone: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(32))),
});

export type BillingCheckoutInput = v.InferOutput<typeof billingCheckoutInputSchema>;

export const billingPaymentStatusSchema = v.picklist([
  "pending",
  "completed",
  "failed",
  "expired",
  "refunded",
]);

export const billingPaymentMethodSchema = v.picklist(["card", "cash", "spei"]);

export const billingPaymentSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  status: billingPaymentStatusSchema,
  method: billingPaymentMethodSchema,
  billingInterval: v.picklist(["monthly", "annual"]),
  amount: v.pipe(v.number(), v.minValue(0)),
  currency: v.pipe(v.string(), v.minLength(1)),
  reference: v.nullable(v.string()),
  nextActionUrl: v.nullable(v.string()),
  expiresAt: v.nullable(v.string()),
  failureReason: v.nullable(v.string()),
  periodStart: v.nullable(v.string()),
  periodEnd: v.nullable(v.string()),
  paidAt: v.nullable(v.string()),
  createdAt: v.string(),
});

export type BillingPayment = v.InferOutput<typeof billingPaymentSchema>;
