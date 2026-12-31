import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { pickSpotAudio } from "@aqui-suena/mobile/lib/spot-media";
import {
  BusinessSpotScreen,
  businessRegistrationCatalogKind,
  businessRegistrationCatalogRootPath,
  businessRegistrationCatalogRouteGuard,
  businessRegistrationResumePath,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useSpotStatus } from "@aqui-suena/ui/spots/use-spot-status";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationSpotRoute() {
  const router = useRouter();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const guard = ready
    ? businessRegistrationCatalogRouteGuard({
        classification,
        details: draft?.details,
        plan,
        flyer: draft?.flyer,
        catalog: draft?.catalog,
        allowed: ["products", "services", "professional-services"],
        requireCatalogComplete: true,
      })
    : null;

  const statusQuery = useSpotStatus(ready);
  const spotTabEnabled = useBusinessRegistrationSpotTab();
  const redirected = useRef(false);
  const kind = businessRegistrationCatalogKind({ classification, plan });

  const catalogRoot =
    kind === null
      ? businessRegistrationResumePath(classification, draft?.details, plan)
      : businessRegistrationCatalogRootPath(kind);

  const spotDisabled = statusQuery.data !== undefined && !statusQuery.data.enabled;
  const redirectTarget = guard ?? (spotDisabled || statusQuery.isError ? catalogRoot : null);

  useEffect(() => {
    if (!ready || redirected.current || redirectTarget === null) {
      return;
    }

    redirected.current = true;
    router.replace(redirectTarget);
  }, [ready, redirectTarget, router]);

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled || statusQuery.data?.enabled === true,
    activeStep: "spot",
  });

  const enabled = statusQuery.data?.enabled === true;

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && draft !== undefined && guard === null && redirectTarget === null && enabled ? (
          <BusinessSpotScreen
            variant={variant}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            pickAudio={pickSpotAudio}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
