import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { useAuthSession } from "@aqui-suena/ui/auth";
import {
  type BusinessPaymentMethod,
  BusinessPaymentResultScreen,
  BusinessPaymentScreen,
  businessRegistrationPaymentRouteGuard,
  EMPTY_BUSINESS_CLASSIFICATION,
  tokenizeConektaCard,
  useBusinessRegistrationPayment,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { ownerRoutes } from "@aqui-suena/ui/owner/routes";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Linking } from "react-native";

export default function BusinessRegistrationPaymentRoute() {
  const router = useRouter();
  const { user } = useAuthSession();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;
  const [preferredMethod, setPreferredMethod] = useState<BusinessPaymentMethod>("card");

  const guard = ready
    ? businessRegistrationPaymentRouteGuard({
        classification,
        details: draft?.details,
        plan,
        flyer: draft?.flyer,
        catalog: draft?.catalog,
      })
    : null;

  const redirected = useRef(false);

  useEffect(() => {
    if (!ready || redirected.current || guard === null) {
      return;
    }

    redirected.current = true;
    router.replace(guard);
  }, [ready, guard, router]);

  const paidPlanId = plan?.planId === "trades" || plan?.planId === "commerce" ? plan.planId : null;

  const tokenizeCard = useCallback(
    (card: {
      readonly number: string;
      readonly name: string;
      readonly expMonth: string;
      readonly expYear: string;
      readonly cvc: string;
    }) =>
      tokenizeConektaCard({
        card,
        publicKey: process.env.EXPO_PUBLIC_CONEKTA_PUBLIC_KEY,
      }),
    [],
  );

  const payment = useBusinessRegistrationPayment({
    planId: paidPlanId ?? "trades",
    billingPeriod: plan?.billingPeriod ?? "annual",
    customerName: draft?.details.name ?? "",
    customerPhone: draft?.details.phone ?? undefined,
    tokenizeCard,
  });

  return (
    <AuthRouteShell>
      {(variant) => {
        if (!ready || draft === undefined || guard !== null || paidPlanId === null) {
          return null;
        }

        const current = payment.payment;

        if (current === null) {
          return (
            <BusinessPaymentScreen
              variant={variant}
              planId={paidPlanId}
              billingPeriod={draft.plan.billingPeriod}
              initialMethod={preferredMethod}
              submitting={payment.submitting}
              error={payment.error === "submit"}
              onSubmit={(submission) => void payment.submit(submission)}
            />
          );
        }

        return (
          <BusinessPaymentResultScreen
            variant={variant}
            payment={current}
            planId={paidPlanId}
            email={user?.email ?? null}
            refreshing={payment.refreshing}
            refreshError={payment.error === "refresh"}
            onRefresh={() => void payment.refresh()}
            onRetry={() => {
              setPreferredMethod(current.method);
              payment.reset();
            }}
            onChooseMethod={(method) => {
              setPreferredMethod(method ?? "card");
              payment.reset();
            }}
            onOpenNextAction={() => {
              if (current.nextActionUrl !== null) {
                void Linking.openURL(current.nextActionUrl);
              }
            }}
            onViewBusiness={() => router.push(ownerRoutes.home)}
          />
        );
      }}
    </AuthRouteShell>
  );
}
