"use client";

import {
  BusinessProductFormScreen,
  businessRegistrationCatalogRouteGuard,
  businessRegistrationRoutes,
  removeBusinessProduct,
  upsertBusinessProduct,
} from "@aqui-suena/ui/business-registration";
import { useBusinessRegistrationDraft } from "@aqui-suena/ui/business-registration/use-business-registration-draft";
import { AuthPageShell } from "@aqui-suena/web/app/auth-page-shell";
import { pickBusinessImage } from "@aqui-suena/web/app/business-media";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef } from "react";

function BusinessProductFormPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const productId = params.get("id");
  const { ready, draft, updateCatalog } = useBusinessRegistrationDraft();

  const guard =
    ready && draft !== undefined
      ? businessRegistrationCatalogRouteGuard({
          classification: draft.classification,
          details: draft.details,
          plan: draft.plan,
          flyer: draft.flyer,
          allowed: ["products"],
        })
      : null;

  const initialProduct =
    productId === null
      ? null
      : (draft?.catalog.products.find((product) => product.id === productId) ?? null);

  const missingProduct =
    ready && draft !== undefined && guard === null && productId !== null && initialProduct === null;

  const redirectTarget = guard ?? (missingProduct ? businessRegistrationRoutes.products : null);
  const redirected = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const pickPhoto = useCallback(() => pickBusinessImage(fileInput.current), []);

  useEffect(() => {
    if (!ready || redirected.current || redirectTarget === null) {
      return;
    }

    redirected.current = true;
    router.replace(redirectTarget);
  }, [ready, redirectTarget, router]);

  return (
    <>
      <AuthPageShell>
        {(variant) =>
          ready && draft !== undefined && redirectTarget === null ? (
            <BusinessProductFormScreen
              variant={variant}
              category={draft.classification.category}
              planId={draft.plan.planId}
              initialProduct={productId === null ? null : initialProduct}
              onPickPhoto={pickPhoto}
              onSave={(product) => {
                updateCatalog({
                  products: upsertBusinessProduct(draft.catalog.products, product),
                });
                router.push(businessRegistrationRoutes.products);
              }}
              onDelete={(productIdToDelete) => {
                updateCatalog({
                  products: removeBusinessProduct(draft.catalog.products, productIdToDelete),
                });
                router.push(businessRegistrationRoutes.products);
              }}
            />
          ) : null
        }
      </AuthPageShell>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden />
    </>
  );
}

export default function BusinessProductFormPage() {
  return (
    <Suspense fallback={null}>
      <BusinessProductFormPageContent />
    </Suspense>
  );
}
