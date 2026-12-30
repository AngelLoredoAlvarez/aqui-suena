"use client";

import {
  BusinessFlyerScreen,
  businessRegistrationPlanAvailable,
  businessRegistrationPlanComplete,
  businessRegistrationResumePath,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { pickBusinessImage } from "@aqui-suena/web/app/business-media";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

export default function BusinessRegistrationFlyerPage() {
  const router = useRouter();
  const { ready, draft, updateFlyer } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const flyerAllowed =
    businessRegistrationPlanAvailable(classification, draft?.details) &&
    businessRegistrationPlanComplete(plan);

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    activeStep: "flyer",
  });

  const redirected = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickFlyer = useCallback(() => pickBusinessImage(fileInput.current), []);

  useEffect(() => {
    if (!ready || redirected.current || flyerAllowed) {
      return;
    }

    redirected.current = true;

    router.replace(businessRegistrationResumePath(classification, draft?.details, plan));
  }, [ready, flyerAllowed, classification, draft?.details, plan, router]);

  return (
    <>
      <AuthPageShell>
        {(variant) =>
          ready && flyerAllowed && draft !== undefined ? (
            <BusinessFlyerScreen
              variant={variant}
              initialOwnsMedia={draft.flyer.ownsMedia}
              tabs={tabs}
              onSelectStep={(tab) => router.push(tab.target)}
              onDraftChange={(value) => updateFlyer(value)}
              onSubmit={(value) => updateFlyer({ ownsMedia: value.ownsMedia })}
              onPickFlyer={pickFlyer}
            />
          ) : null
        }
      </AuthPageShell>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden />
    </>
  );
}
