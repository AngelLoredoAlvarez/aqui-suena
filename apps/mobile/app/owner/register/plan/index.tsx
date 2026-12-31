import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import {
  BusinessPlanScreen,
  businessRegistrationPlanAvailable,
  businessRegistrationResumePath,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationPlanRoute() {
  const router = useRouter();
  const { ready, draft, updatePlan } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;

  const planAllowed = businessRegistrationPlanAvailable(classification, draft?.details);

  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan: draft?.plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "plan",
  });

  const redirected = useRef(false);

  useEffect(() => {
    if (!ready || redirected.current || planAllowed) {
      return;
    }

    redirected.current = true;

    router.replace(businessRegistrationResumePath(classification, draft?.details));
  }, [ready, planAllowed, classification, draft?.details, router]);

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && planAllowed && draft !== undefined ? (
          <BusinessPlanScreen
            variant={variant}
            category={classification.category}
            initialBillingPeriod={draft.plan.billingPeriod}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onCompare={() => router.push(businessRegistrationRoutes.planCompare)}
            onBillingPeriodChange={(billingPeriod) => updatePlan({ billingPeriod })}
            onSubmit={({ planId, billingPeriod }) => {
              updatePlan({ planId, billingPeriod });
              router.push(businessRegistrationRoutes.flyer);
            }}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
