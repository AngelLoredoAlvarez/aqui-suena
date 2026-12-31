"use client";

import {
  BusinessProductsScreen,
  businessPlanQuotas,
  businessProductFormPath,
  businessRegistrationCatalogRouteGuard,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function BusinessRegistrationProductsPage() {
  const router = useRouter();
  const { ready, draft } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const guard = ready
    ? businessRegistrationCatalogRouteGuard({
        classification,
        details: draft?.details,
        plan,
        allowed: ["products"],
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

  const quotas = businessPlanQuotas(plan);

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    flyer: draft?.flyer,
    activeStep: "catalog",
  });

  return (
    <AuthPageShell>
      {(variant) =>
        ready && draft !== undefined && guard === null ? (
          <BusinessProductsScreen
            variant={variant}
            products={draft.catalog.products}
            quota={quotas.products}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onAdd={() => router.push(businessRegistrationRoutes.productForm)}
            onEdit={(id) => router.push(businessProductFormPath(id))}
          />
        ) : null
      }
    </AuthPageShell>
  );
}
