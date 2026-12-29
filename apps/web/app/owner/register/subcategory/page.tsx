"use client";

import {
  BusinessSubcategoryScreen,
  businessDetailsPath,
  businessRegistrationRoutes,
  parseBusinessClassificationParams,
} from "@aqui-suena/ui/business-registration";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function BusinessRegistrationSubcategoryPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const parsed = parseBusinessClassificationParams(Object.fromEntries(params.entries()));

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

  return (
    <AuthPageShell>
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
