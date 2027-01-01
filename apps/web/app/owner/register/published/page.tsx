"use client";

import {
  BusinessPublishedScreen,
  businessRegistrationPublishedRouteGuard,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { ownerRoutes } from "@aqui-suena/ui/owner/routes";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationPublishedPage() {
  const router = useRouter();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const guard = ready
    ? businessRegistrationPublishedRouteGuard({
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

  return (
    <AuthPageShell>
      {(variant) =>
        ready && draft !== undefined && guard === null ? (
          <BusinessPublishedScreen
            variant={variant}
            onViewBusiness={() => router.push(ownerRoutes.home)}
          />
        ) : null
      }
    </AuthPageShell>
  );
}
