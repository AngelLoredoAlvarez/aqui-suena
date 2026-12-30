"use client";

import {
  BusinessCategoryScreen,
  businessDetailsPath,
  businessRegistrationStepTabs,
  businessSubcategoryPath,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function BusinessRegistrationCategoryPage() {
  const router = useRouter();
  const { ready, draft, updateClassification } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan: draft?.plan,
    activeStep: "category",
  });

  return (
    <AuthPageShell>
      {(variant) =>
        ready ? (
          <BusinessCategoryScreen
            variant={variant}
            initialCategory={classification.category}
            initialCategoryOther={classification.categoryOther ?? ""}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={({ category, categoryOther }) =>
              updateClassification({ category, categoryOther })
            }
            onOpenSubcategory={(category) => {
              updateClassification({ category });
              router.push(businessSubcategoryPath(category));
            }}
            onSubmit={(value) => {
              updateClassification({
                category: value.category,
                categoryOther: value.categoryOther,
              });
              router.push(
                businessDetailsPath({
                  category: value.category,
                  subcategory: null,
                  categoryOther: value.categoryOther,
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
