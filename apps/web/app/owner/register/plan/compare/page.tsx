"use client";

import {
  BusinessComparePlansScreen,
  businessRegistrationPlanAvailable,
  businessRegistrationResumePath,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationPlanComparePage() {
  const router = useRouter();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const planAllowed = businessRegistrationPlanAvailable(classification, draft?.details);
  const redirected = useRef(false);

  useEffect(() => {
    if (!ready || redirected.current || planAllowed) {
      return;
    }

    redirected.current = true;
    router.replace(businessRegistrationResumePath(classification, draft?.details));
  }, [ready, planAllowed, classification, draft?.details, router]);

  return (
    <AuthPageShell>
      {(variant) =>
        ready && planAllowed ? <BusinessComparePlansScreen variant={variant} /> : null
      }
    </AuthPageShell>
  );
}
