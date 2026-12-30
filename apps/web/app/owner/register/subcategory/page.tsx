"use client";

import {
  BusinessSubcategoryScreen,
  businessDetailsPath,
  businessRegistrationRoutes,
  businessRegistrationStepTabs,
  EMPTY_BUSINESS_CLASSIFICATION,
  parseBusinessClassificationParams,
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
            initialOther={storedMatches ? (stored?.subcategoryOther ?? "") : ""}
            tabs={tabs}
            onSelectStep={(tab) => router.push(tab.target)}
            onDraftChange={({ subcategory, subcategoryOther }) =>
              updateClassification({
                category,
                subcategory,
                subcategoryOther: subcategoryOther.length > 0 ? subcategoryOther : null,
              })
            }
            onSubmit={(value) => {
              updateClassification({
                category,
                subcategory: value.subcategory,
                subcategoryOther: value.subcategoryOther,
              });
              router.push(
                businessDetailsPath({
                  ...parsed,
                  category,
                  subcategory: value.subcategory,
                  subcategoryOther: value.subcategoryOther,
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
