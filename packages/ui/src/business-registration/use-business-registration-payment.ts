import {
  type BillingPayment,
  createBillingCheckout,
  fetchBillingPayment,
} from "@aqui-suena/api/client/billing";
import {
  type BusinessPaymentSubmission,
  createBusinessPaymentIdempotencyKey,
  parseBusinessCardExpiry,
  sanitizeBusinessCardCvv,
  sanitizeBusinessCardNumber,
} from "@aqui-suena/ui/business-registration/payment";
import type { BusinessBillingPeriod } from "@aqui-suena/ui/business-registration/plan";
import { useCallback, useRef, useState } from "react";

export type BusinessCardTokenize = (card: {
  readonly number: string;
  readonly name: string;
  readonly expMonth: string;
  readonly expYear: string;
  readonly cvc: string;
}) => Promise<string>;

export type UseBusinessRegistrationPaymentOptions = {
  readonly planId: "trades" | "commerce";
  readonly billingPeriod: BusinessBillingPeriod;
  readonly customerName: string;
  readonly customerPhone?: string;
  readonly tokenizeCard: BusinessCardTokenize;
};

export function useBusinessRegistrationPayment({
  planId,
  billingPeriod,
  customerName,
  customerPhone,
  tokenizeCard,
}: UseBusinessRegistrationPaymentOptions) {
  const [payment, setPayment] = useState<BillingPayment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<"submit" | "refresh" | null>(null);
  const paymentRef = useRef<BillingPayment | null>(null);
  const attemptRef = useRef<{ signature: string; key: string } | null>(null);

  paymentRef.current = payment;

  const submit = useCallback(
    async (submission: BusinessPaymentSubmission): Promise<void> => {
      setError(null);
      setSubmitting(true);

      try {
        const signature = `${submission.method}:${planId}:${billingPeriod}`;

        if (attemptRef.current?.signature !== signature) {
          attemptRef.current = {
            signature,
            key: createBusinessPaymentIdempotencyKey(),
          };
        }

        let cardToken: string | undefined;

        if (submission.method === "card") {
          const expiry = parseBusinessCardExpiry(submission.card.expiry);

          if (expiry === null) {
            throw new Error("Invalid card expiry");
          }

          cardToken = await tokenizeCard({
            number: sanitizeBusinessCardNumber(submission.card.number),
            name: submission.card.name.trim(),
            expMonth: expiry.expMonth,
            expYear: expiry.expYear,
            cvc: sanitizeBusinessCardCvv(submission.card.cvv),
          });
        }

        const resolvedCustomerName =
          submission.method === "card" ? submission.card.name.trim() : customerName.trim();

        const phone = customerPhone?.trim() ?? "";

        const created = await createBillingCheckout({
          planId,
          billingInterval: billingPeriod,
          method: submission.method,
          idempotencyKey: attemptRef.current.key,
          ...(cardToken === undefined ? {} : { cardToken }),
          customerName: resolvedCustomerName,
          ...(phone.length === 0 ? {} : { customerPhone: phone }),
        });

        setPayment(created);
      } catch {
        setError("submit");
      } finally {
        setSubmitting(false);
      }
    },
    [billingPeriod, customerName, customerPhone, planId, tokenizeCard],
  );

  const refresh = useCallback(async (): Promise<void> => {
    const current = paymentRef.current;

    if (current === null) {
      return;
    }

    setError(null);
    setRefreshing(true);

    try {
      setPayment(await fetchBillingPayment(current.id));
    } catch {
      setError("refresh");
    } finally {
      setRefreshing(false);
    }
  }, []);

  const reset = useCallback((): void => {
    attemptRef.current = null;
    setPayment(null);
    setError(null);
  }, []);

  return { payment, submitting, refreshing, error, submit, refresh, reset };
}
