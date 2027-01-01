import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { pickBusinessMedia } from "@aqui-suena/mobile/lib/business-media";
import {
  BusinessFlyerScreen,
  businessRegistrationCatalogKind,
  businessRegistrationCatalogRootPath,
  businessRegistrationPlanAvailable,
  businessRegistrationPlanComplete,
  businessRegistrationResumePath,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationFlyerRoute() {
  const router = useRouter();
  const { ready, draft, updateFlyer } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const flyerAllowed =
    businessRegistrationPlanAvailable(classification, draft?.details) &&
    businessRegistrationPlanComplete(plan);

  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "flyer",
  });

  const redirected = useRef(false);

  useEffect(() => {
    if (!ready || redirected.current || flyerAllowed) {
      return;
    }

    redirected.current = true;

    router.replace(businessRegistrationResumePath(classification, draft?.details, plan));
  }, [ready, flyerAllowed, classification, draft?.details, plan, router]);

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && flyerAllowed && draft !== undefined ? (
          <BusinessFlyerScreen
            variant={variant}
            initialOwnsMedia={draft.flyer.ownsMedia}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={(value) => updateFlyer(value)}
            onSubmit={(value) => {
              updateFlyer({ ownsMedia: value.ownsMedia });

              const catalogKind = businessRegistrationCatalogKind({ classification, plan });

              router.push(
                catalogKind === null
                  ? businessRegistrationRoutes.publish
                  : businessRegistrationCatalogRootPath(catalogKind),
              );
            }}
            onPickFlyer={pickBusinessMedia}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
