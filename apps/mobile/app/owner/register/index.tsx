import { AuthRouteShell } from "@aqui-suena/mobile/components/auth-route-shell";
import {
  BusinessCategoryScreen,
  businessDetailsPath,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration";
import { useRouter } from "expo-router";

export default function BusinessRegistrationCategoryRoute() {
  const router = useRouter();

  return (
    <AuthRouteShell>
      {(variant) => (
        <BusinessCategoryScreen
          variant={variant}
          onOpenSubcategory={(category) => router.push(businessSubcategoryPath(category))}
          onSubmit={(value) =>
            router.push(
              businessDetailsPath({
                category: value.category,
                subcategory: null,
                categoryOther: value.categoryOther,
                subcategoryOther: null,
              }),
            )
          }
        />
      )}
    </AuthRouteShell>
  );
}
