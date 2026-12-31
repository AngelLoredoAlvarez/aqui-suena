"use client";

import {
  BusinessCategoryScreen,
  businessDetailsPath,
  businessRegistrationStepTabs,
  businessSubcategoryPath,
  EMPTY_BUSINESS_CLASSIFICATION,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function BusinessRegistrationCategoryPage() {
  const router = useRouter();
  const { ready, draft, updateClassification } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const spotTabEnabled = useBusinessRegistrationSpotTab();
  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan: draft?.plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "category",
  });

  return (
    <AuthPageShell>
      {(variant) =>
        ready ? (
          <BusinessCategoryScreen
            variant={variant}
            initialCategory={classification.category}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={({ category }) => updateClassification({ category })}
            onOpenSubcategory={(category) => {
              updateClassification({ category });
              router.push(businessSubcategoryPath(category));
            }}
            onSubmit={(value) => {
              updateClassification({ category: value.category });
              router.push(
                businessDetailsPath({
                  category: value.category,
                  subcategory: null,
                  categoryOther: null,
                  subcategoryOther: null,
                }),
              );
            }}
          />
        ) : null
      }
    </AuthPageShell>
  );
}
