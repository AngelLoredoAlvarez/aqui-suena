import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import { pickBusinessMedia } from "@aqui-suena/mobile/lib/business-media";
import {
  BusinessDetailsScreen,
  businessRegistrationClassificationComplete,
  businessRegistrationResumePath,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  parseBusinessClassificationParams,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationDetailsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    subcategory?: string;
    categoryOther?: string;
    subcategoryOther?: string;
  }>();
  const parsed = parseBusinessClassificationParams(params);
  const { ready, draft, updateClassification, updateDetails } = useBusinessRegistrationDraft();
  const synced = useRef(false);
  const redirected = useRef(false);

  const effectiveClassification =
    parsed.category !== null ? parsed : (draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION);

  const detailsAllowed = businessRegistrationClassificationComplete(effectiveClassification);

  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const tabs = businessRegistrationStepTabs({
    classification: effectiveClassification,
    details: draft?.details,
    plan: draft?.plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "details",
  });

  useEffect(() => {
    if (!ready || redirected.current || detailsAllowed) {
      return;
    }

    redirected.current = true;
    router.replace(businessRegistrationResumePath(effectiveClassification));
  }, [ready, detailsAllowed, effectiveClassification, router]);

  useEffect(() => {
    if (!ready || !detailsAllowed || synced.current || parsed.category === null) {
      return;
    }

    synced.current = true;
    updateClassification(parsed);
  }, [ready, detailsAllowed, parsed, updateClassification]);

  return (
    <AuthRouteShell>
      {(variant) =>
        ready && detailsAllowed ? (
          <BusinessDetailsScreen
            variant={variant}
            category={effectiveClassification.category}
            initialValue={draft?.details}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={(value) => updateDetails(value)}
            onSubmit={(value) => {
              updateDetails(value);
              router.push(businessRegistrationRoutes.plan);
            }}
            onPickLogo={pickBusinessMedia}
            onPickCover={pickBusinessMedia}
          />
        ) : null
      }
    </AuthRouteShell>
  );
}
