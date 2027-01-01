"use client";

import {
  BusinessTradeCatalogScreen,
  businessPlanQuotas,
  businessRegistrationCatalogKind,
  businessRegistrationCatalogRouteGuard,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { pickBusinessImage } from "@aqui-suena/web/app/business-media";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

export default function BusinessRegistrationServiceWorksPage() {
  const router = useRouter();
  const { ready, draft, updateCatalog } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const plan = draft?.plan;

  const guard = ready
    ? businessRegistrationCatalogRouteGuard({
        classification,
        details: draft?.details,
        plan,
        flyer: draft?.flyer,
        allowed: ["services"],
      })
    : null;

  const kind = businessRegistrationCatalogKind({ classification, plan });
  const redirected = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickPhoto = useCallback(() => pickBusinessImage(fileInput.current), []);

  useEffect(() => {
    if (!ready || redirected.current || guard === null) {
      return;
    }

    redirected.current = true;
    router.replace(guard);
  }, [ready, guard, router]);

  const quotas = businessPlanQuotas(plan);

  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "catalog",
  });

  return (
    <>
      <AuthPageShell>
        {(variant) => {
          if (!ready || draft === undefined || guard !== null || kind !== "services") {
            return null;
          }

          const mobile = variant === "mobile";

          return (
            <BusinessTradeCatalogScreen
              variant={variant}
              step={mobile ? 2 : "combined"}
              services={draft.catalog.services}
              servicesQuota={quotas.services}
              works={draft.catalog.workEntries}
              worksQuota={quotas.workEntries}
              workPhotosOwnsMedia={draft.catalog.workPhotos.ownsMedia}
              photosQuota={quotas.workPhotosPerEntry}
              workServiceLinkQuota={quotas.workEntriesPerService}
              servicePhotosQuota={quotas.photosPerService}
              onChangeServices={(services) => updateCatalog({ services: [...services] })}
              onChangeWorks={(workEntries) => updateCatalog({ workEntries: [...workEntries] })}
              onChangeWorkPhotosOwnsMedia={(ownsMedia) =>
                updateCatalog({ workPhotos: { ownsMedia } })
              }
              onPickPhoto={pickPhoto}
              onComplete={() => router.push(businessRegistrationRoutes.publish)}
              tabs={tabs}
              onSelectStep={(tab) => router.push(tab.target)}
            />
          );
        }}
      </AuthPageShell>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden />
    </>
  );
}
