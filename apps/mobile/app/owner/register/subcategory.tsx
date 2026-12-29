import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import {
  BusinessSubcategoryScreen,
  businessDetailsPath,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function BusinessRegistrationSubcategoryRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; categoryOther?: string }>();
  const parsed = parseBusinessClassificationParams(params);
  const category = parsed.category === "professional" ? "professional" : "trades";

  return (
    <AuthRouteShell>
      {(variant) => (
        <BusinessSubcategoryScreen
          variant={variant}
          category={category}
          onSubmit={(value) =>
            router.push(
              businessDetailsPath({
                ...parsed,
                category,
                subcategory: value.subcategory,
                subcategoryOther: value.subcategoryOther,
              }),
            )
          }
        />
      )}
    </AuthRouteShell>
  );
}
