import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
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
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";

export default function BusinessRegistrationSubcategoryRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; categoryOther?: string }>();
  const parsed = parseBusinessClassificationParams(params);
  const category =
    parsed.category === "professional" || parsed.category === "trades" ? parsed.category : null;
  const { ready, draft, updateClassification } = useBusinessRegistrationDraft();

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

  const spotTabEnabled = useBusinessRegistrationSpotTab();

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
    <AuthRouteShell>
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
    </AuthRouteShell>
  );
}
