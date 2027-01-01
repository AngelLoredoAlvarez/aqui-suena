"use client";

import {
  BusinessProfessionalServicesScreen,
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

export default function BusinessRegistrationServicesPage() {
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
        allowed: ["services", "professional-services"],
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
          if (!ready || draft === undefined || guard !== null || kind === null) {
            return null;
          }

          if (kind === "professional-services") {
            return (
              <BusinessProfessionalServicesScreen
                variant={variant}
                services={draft.catalog.services}
                quota={quotas.services}
                onChange={(services) => updateCatalog({ services: [...services] })}
                onPublish={() => router.push(businessRegistrationRoutes.publish)}
                tabs={tabs}
                onSelectStep={(tab) => router.push(tab.target)}
              />
            );
          }

          return (
            <BusinessTradeCatalogScreen
              variant={variant}
              step={variant === "mobile" ? 1 : "combined"}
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
              onContinue={
                variant === "mobile"
                  ? () => router.push(businessRegistrationRoutes.serviceWorks)
                  : undefined
              }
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
