"use client";

import {
  BusinessSubcategoryScreen,
  businessDetailsPath,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  parseBusinessClassificationParams,
  useBusinessRegistrationSpotTab,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function BusinessRegistrationSubcategoryPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parseBusinessClassificationParams(Object.fromEntries(params.entries()));
  const { ready, draft, updateClassification } = useBusinessRegistrationDraft();
  const spotTabEnabled = useBusinessRegistrationSpotTab();

  const category =
    parsed.category === "trades" || parsed.category === "professional" ? parsed.category : null;

  useEffect(() => {
    if (category === null) {
      router.replace(businessRegistrationRoutes.category);
    }
  }, [category, router]);

  if (category === null) {
    return null;
  }

  const stored = draft?.classification;
  const storedMatches = stored?.category === category;
  const effectiveClassification = storedMatches
    ? stored
    : {
        ...EMPTY_BUSINESS_CLASSIFICATION,
        category,
        categoryOther: parsed.categoryOther,
      };
  const tabs = businessRegistrationStepTabs({
    classification: effectiveClassification,
    details: draft?.details,
    plan: draft?.plan,
    flyer: draft?.flyer,
    catalog: draft?.catalog,
    spotEnabled: spotTabEnabled,
    activeStep: "subcategory",
  });

  return (
    <AuthPageShell>
      {(variant) =>
        ready ? (
          <BusinessSubcategoryScreen
            variant={variant}
            category={category}
            initialSubcategory={storedMatches ? (stored?.subcategory ?? null) : null}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={({ subcategory }) =>
              updateClassification({
                category,
                subcategory,
                subcategoryOther: null,
              })
            }
            onSubmit={(value) => {
              updateClassification({
                category,
                subcategory: value.subcategory,
                subcategoryOther: null,
              });
              router.push(
                businessDetailsPath({
                  ...parsed,
                  category,
                  subcategory: value.subcategory,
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

export default function BusinessRegistrationSubcategoryPage() {
  return (
    <Suspense fallback={null}>
      <BusinessRegistrationSubcategoryPageContent />
    </Suspense>
  );
}
