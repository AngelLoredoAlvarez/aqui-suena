import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import {
  BusinessCategoryScreen,
  businessDetailsPath,
  businessRegistrationStepTabs,
  businessSubcategoryPath,
  EMPTY_BUSINESS_CLASSIFICATION,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { useRouter } from "expo-router";

export default function BusinessRegistrationCategoryRoute() {
  const router = useRouter();
  const { ready, draft, updateClassification } = useBusinessRegistrationDraft();
  const classification = draft?.classification ?? EMPTY_BUSINESS_CLASSIFICATION;
  const tabs = businessRegistrationStepTabs({
    classification,
    details: draft?.details,
    plan: draft?.plan,
    flyer: draft?.flyer,
    activeStep: "category",
  });

  return (
    <AuthRouteShell>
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
    </AuthRouteShell>
  );
}
