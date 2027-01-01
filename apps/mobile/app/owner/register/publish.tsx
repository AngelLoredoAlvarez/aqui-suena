import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import {
  BusinessPublishScreen,
  businessPublishRequiresPayment,
  businessRegistrationPublishRouteGuard,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationPublishRoute() {
  const router = useRouter();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const guard = ready
    ? businessRegistrationPublishRouteGuard({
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

  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "publish",
  });

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && draft !== undefined && guard === null ? (
          <BusinessPublishScreen
            variant={variant}
            planId={plan?.planId ?? null}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onSubmit={() => {
              router.push(
                businessPublishRequiresPayment(plan?.planId)
                  ? businessRegistrationRoutes.payment
                  : businessRegistrationRoutes.published,
              );
            }}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
