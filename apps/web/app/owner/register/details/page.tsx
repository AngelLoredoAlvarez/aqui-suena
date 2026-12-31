"use client";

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
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { pickBusinessImage } from "@aqui-suena/web/app/business-media";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef } from "react";

function BusinessRegistrationDetailsPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parseBusinessClassificationParams(Object.fromEntries(params.entries()));
  const { ready, draft, updateClassification, updateDetails } = useBusinessRegistrationDraft();
  const synced = useRef(false);
  const redirected = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickMedia = useCallback(() => pickBusinessImage(fileInput.current), []);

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
    <>
      <AuthPageShell>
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
              onPickLogo={pickMedia}
              onPickCover={pickMedia}
            />
          ) : null
        }
      </AuthPageShell>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden />
    </>
  );
}

export default function BusinessRegistrationDetailsPage() {
  return (
    <Suspense fallback={null}>
      <BusinessRegistrationDetailsPageContent />
    </Suspense>
  );
}
