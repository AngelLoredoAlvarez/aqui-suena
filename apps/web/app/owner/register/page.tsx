"use client";

import {
  BusinessCategoryScreen,
  businessDetailsPath,
  businessSubcategoryPath,
} from "@aqui-suena/ui/business-registration";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter } from "next/navigation";

export default function BusinessRegistrationCategoryPage() {
  const router = useRouter();

  return (
    <AuthPageShell>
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
    </AuthPageShell>
  );
}
