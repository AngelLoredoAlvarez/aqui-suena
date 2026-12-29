"use client";

import {
  BusinessDetailsScreen,
  businessRegistrationClassificationComplete,
  businessRegistrationResumePath,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

function BusinessRegistrationDetailsPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parseBusinessClassificationParams(Object.fromEntries(params.entries()));
  const { ready, draft, updateClassification, updateDetails } = useBusinessRegistrationDraft();
  const synced = useRef(false);
  const redirected = useRef(false);
  const effectiveClassification =
    parsed.category !== null ? parsed : (draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION);
  const detailsAllowed = businessRegistrationClassificationComplete(effectiveClassification);
  const tabs = businessRegistrationStepTabs({
    classification: effectiveClassification,
    details: draft?.details,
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
    <AuthPageShell>
      {(variant) =>
        ready && detailsAllowed ? (
          <BusinessDetailsScreen
            variant={variant}
            initialValue={draft?.details}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={(value) => updateDetails(value)}
            onSubmit={(value) => updateDetails(value)}
          />
        ) : null
      }
    </AuthPageShell>
  );
}

export default function BusinessRegistrationDetailsPage() {
  return (
    <Suspense fallback={null}>
      <BusinessRegistrationDetailsPageContent />
    </Suspense>
  );
}
